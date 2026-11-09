# ADR0014 — Preparação mínima comum B0–B5

## Estado e decisão

**Atualização vigente:** o [adendo §13](../implementation/022-shared-core-design.md#13-f022-r4-01--fechamento-do-corpus-sql-não-aprovação-g4-global)
reconcilia F022-R4-01: conclusão scoped do corpus SQL não é aprovação G4 global.
O [adendo de implementação §11](../implementation/022-shared-core-design.md#11-adendo-vigente--finding-b3-t-e-patch-mínimo-autorizado)
registra o B3-T native1 medido e a autorização humana posterior **“Autorizar patch
mínimo”**. Há GO condicionado para esse patch e suas provas, não native0 presumido
nem freeze. Os parágrafos originais abaixo preservam a decisão anterior à medição.

Desenho fechado em 07/11/2026 para a [story022](../stories/022-shared-core-foundation.md).
**Não é freeze, aprovação QA ou GO irrestrito de implementação.** Há um bloqueador
estático B3 identificado abaixo; sua confirmação native focal precede a composição
e a suíte cara. O [contrato executável](../implementation/022-shared-core-design.md)
define assinaturas, arquivos, oracles e critério de parada. Status da story não foi
alterado nesta missão Architect.

O pedido humano “conclua o core”, após “Preparar uma vez, congelar” e “Consolidar
mínima”, autoriza preparar B0–B5. Não autoriza X03–X05, implementação integral X02,
kernel genérico, serviços externos, upgrade dos pins existentes ou publicação.

## Decisões fechadas

1. **B0:** compor apenas os deltas018/019 aprovados da main: registry com closures,
   capability de binding fora do DI, reserva eager e accessors readonly. Não
   reproduzir o registry antigo nem fazer merge da árvore. Proveniência no desenho.
2. **B1:** adicionar somente `/context`, com `createContextRuntime`,
   `createTenantRuntime` e `assertContextScopeEqual`. Usar `ContextScope` e
   `TenantScope` existentes, cada instância com seu frame privado já implementado;
   nenhum segundo mecanismo de ALS/autorização, getter global, sessão SQL ou
   caminho “preauthorized”. Root conserva exatamente seus dois exports runtime.
3. **Composição recurso→SQL:** o DB reautoriza normalmente; a primeira operação
   do callback SQL compara perfil, presença das dimensões e valores canônicos.
   Arrays têm igualdade **ordenada**, sem sort/deduplicação implícitos. Metadata é
   dado, não credencial. Comparação não autentica, não autoriza nem atesta lifetime.
4. **B2:** mover a montagem genérica sync/async018 e seu único registry para
   `src/nest/registration.ts`, privado ao pacote. Receber a classe do módulo,
   captura, factory concretamente tipada e token. Adapters futuros chamam a mesma
   montagem sem editar seu registry. Não publicar factory arbitrária nem apagar
   tipos pg; não mover lógica SQL para esse helper.
5. **B3:** selecionar **`postgres@4.1.0` exato, somente dev/probe**. Engines >=18
   permitem avaliar Node26, não provam suporte. Não adicionar peer, runtime adapter
   ou export postgres.js. A rota candidata pública é `drizzle({client: sql,
   relations}).transaction(...)`, com `sql` sendo o `Sql` root real, dedicado e
   consumer-owned; não `drizzle(ReservedSql)` nem `drizzle(TransactionSql)`.
6. **B4:** um descriptor independente de subpaths, literal e versionado nos testes,
   enumera os quatro atuais mais `/context`. Cada entrada fixa JS/d.ts, exports
   runtime, closure e lane. Não derivar aprovação do manifest/tgz, usar wildcard
   ou declarar entrypoints futuros vazios. Reutilizar receipt global, supervisor,
   pack authority e harness instalado sem rewrite014.
7. **B5:** documentar regiões públicas observáveis e testar wrapper com test double,
   sem instalar instrumentação. `observe` privado de lease/manager é canal de
   integridade: falha não é best-effort, nem ponto de extensão OTel/eventos.

## Bloqueador B3 — conflito nas declarations realmente escolhidas

No RC.5 instalado nesta worktree:

- `postgres-js/driver.d.ts:11–18` requer `TClient extends Sql`;
- `postgres-js/session.d.ts:18` declara `PostgresJsSession<TSQL extends Sql,...>`;
- a mesma declaration, linha34, usa `PostgresJsSession<TransactionSql,...>`;
- postgres4.1.0 declara `TransactionSql extends ISql`, não `Sql`; faltam os
  membros de pool, inclusive `options`, `end`, `close` e `reserve`.

Essa aplicação de generic incompatível está na dependência pública e é alcançada
também pela rota `db.transaction`. Não é só um problema de nossa escolha de
reservar conexão. É **conflito estrutural verificado por leitura**, com diagnóstico
native esperado TS2344, **ainda não medido** nesta missão, que não pode executar
compiler. O conjunto completo de diagnósticos novos permanece desconhecido.
O patch020 cobre somente as quatro interfaces Config autorizadas, não esta
declaration. Não converter o novo conflito em waiver, ampliar020 ou usar
`skipLibCheck`, cast/shim, module augmentation ou outro pin silenciosamente.

**Parada consolidada:** após admissão PO do passo focal, instalar o pin somente
em dev, reaplicar020 conscientemente se necessário e executar o check B3-T
especificado no desenho. Qualquer diagnóstico novo impede o probe SQL, a suíte
cara e o freeze. Reportar os brutos ao coordenador/usuário para decisão explícita.
Se o check contradisser a previsão, conservar essa evidência e executar B3-R;
não assumir que compilação prova isolamento ou cleanup. Esta ADR não presume
uma exceção nem uma solução externa que ainda não foi autorizada.

## Alternativas rejeitadas e consequências

| Alternativa | Motivo da rejeição |
| --- | --- |
| Segundo ALS/validador ou runtime que abre transação vazia para recursos | Duplica autoridade ou acopla efeitos não SQL ao banco |
| Metadata de recurso substitui authorizer SQL | Permite discrepância entre awaits/revogação e cache sob escopo incorreto |
| Converter ReservedSql/TransactionSql em Sql, copiar options ou imitar pool | Contrato falso; RC.5 escreve parsers/serializers no client |
| Extrair kernel/refatorar pg para helpers genéricos existentes | Não necessário à preparação; aumenta regressão sem evidência |
| Registry/factory pública ou registry por driver | Amplia autoridade pública ou perde unicidade por aplicação |
| Manifest candidato autoriza seus próprios exports | Elimina independência do oracle de distribuição |
| Hooks dentro de COMMIT/cleanup para expansão futura | Não há requisito aprovado que justifique alterar controle de integridade |

Sem meta nova de performance, escala, SLA ou cancelamento universal. Segurança,
privacy, resultado/erro primário e cleanup owned prevalecem sobre otimização.
Handles já entregues não são revogados e metadata não expira automaticamente.
Nest12.4.0 observado não muda a baseline12.3.3. Drizzle continua RC.5; TS7.0.2,
pg/@types8.23.1, mysql2 dev3.24.6 e Node26.13.0 permanecem.

## Evidência e reabertura

Freeze exige B3-T/B3-R e QA independente do candidato composto, um conjunto de
gates e o mesmo tgz novo em consumidor/exemplo. Findings de segurança ou
incompatibilidade comprovada reabrem o contrato explicitamente; extensão de
manifest/test descriptor não autoriza mudar o executor pg.

Memória consultada: **sim, pelo coordenador e resumida no despacho**, reutilizada
como histórico e confrontada com fontes. Grounded-docs da tarefa: postgres4.1.0
README/types exatos, Nest custom providers/lifecycle rolling e Drizzle transactions
rolling; não equivalem a teste desses pins. Não houve gates/probes/instalação nesta
missão. Última referência verde histórica: QA020 R2/freeze38,
`1e75393cf0ee87159e3fb1f85f7683f06a3bba79ad4bf85affc80529be032d0c`.

## Adendo vigente — B3-T confirmado e exceção humana restrita

O [B3-T mínimo medido](../implementation/022-b3-type-probe.md) confirmou native1
**apenas TS2344 em session.d.ts:34:30**, zero erros locais/TS2420, com020 PATCHED.
Os36 arquivos brutos, FAIL original e cleanup do sandbox permanecem históricos;
10122 entradas da baseline estavam inalteradas. Não reexecutar a baseline falha
sem motivo novo nem substituir seu resultado por evidência do patch futuro.

Após esse finding real, o usuário autorizou **“Autorizar patch mínimo”**. Essa
decisão substitui **somente** a proibição anterior de corrigir estas duas
declarations, não as demais restrições:

```diff
-PostgresJsSession<TSQL extends Sql, TRelations extends AnyRelations>
+PostgresJsSession<TSQL extends Sql | TransactionSql, TRelations extends AnyRelations>
```

Uma ocorrência por arquivo, linha18 de `postgres-js/session.d.ts` e
`postgres-js/session.d.cts`. Helper separado
`compat/drizzle-rc5-postgres-js-types.mjs`, receita independente
`drizzle-rc5-postgres-js-session-v1`, SHA256 canônico
`de8b9ac2ad3272e9c16aca9607f15e3932ec31998ca3454698a1770383ff10fa`.
Pre/postimages e witnesses exatos estão no adendo022. Sem JS/CJS/maps, outro
generic, ISql universal, cast, shim, waiver, postinstall ou mudança de pins/flags.
`drizzle(client)` continua exigindo **Sql root**; TransactionSql/ReservedSql não
viram Sql. A união corrige a sessão interna, não o contrato root do driver.

**Empacotar o helper novo agora**, como arquivo compat explícito ao lado de020,
sem novo subpath/export/bin. Preservar bytes/helper/receita020, incluindo seu hash
canônico `4e79ce32ccb5de4afe2de028276fb0b07a060848c98c3810fc35422be5a05649`.
Authority, snapshot e inspector só recebem as extensões delimitadas no adendo;
manifest não aprova seu próprio helper. Aplicação é explícita em dev/probe com
postgres4.1.0; consumidores sem esse driver podem permanecer somente020 PATCHED,
com estado022 físico reportado sem inventar aplicação.

Repetir B3-T é justificado por **finding + patch novo autorizado**: native0 ESM e
CJS, inferência e negativos específicos são condições, não resultados já obtidos.
Depois, B3-R público focal com isolamento/rollback/reuse/fault cleanup reais e
limites de ACK opaco explicitados; só então composto e QA independente do snapshot.
Não executar todos os gates no autor. Falha nova/limite real permanece STOP.

Finding documental resolvido: `tests/context-runtime.test.ts` já pertence015;
022 usa `context-public-runtime.test.ts` e `context-public-runtime.types.ts`,
sem sobrescrever015. Uma continuação Architect por finding/autorização novos;
somente os dois documentos alterados, coleta estática read-only de hashes/bytes,
sem compiler, helper executado, install, probe, fonte, story ou ledger. Memória
consultada: sim, resumo do coordenador e evidência medida reaproveitados.

## Adendo — F022-R4-01: corpus completo do comando, G4 separado

**Decisão limitada à preparação B0–B5 já autorizada, sem waiver:** corrigir o
fechamento do runner SQL existente para permitir native0 **somente** quando todo
seu corpus selecionado tiver prova íntegra. `full` seleciona legado21 IDs/47 records
(text19/uuid14/override14) mais contextual16 markers/quatro fixtures nas duas
imagens pinadas18.6; não seleciona handoffs nem os children nativos separados.
Seu exit não pode continuar dependendo exclusivamente de mode context015, nem
passar a significar execução de todas as obrigações G4.

[QA R4](../qa/022-shared-core-review-r4.md) permanece **BLOCKED/native1**, receipt
corretamente revogado, HTTP/distribuição não executados. Esta decisão não altera
seus brutos nem os reinterpreta como PASS. Não basta apagar blocked/setar0.
O [desenho §13](../implementation/022-shared-core-design.md#13-f022-r4-01--fechamento-do-corpus-sql-não-aprovação-g4-global)
fecha os catálogos independentes, multiplicidades por profile, matriz/markers,
roles/oracles/host balance/ausências e testes negativos necessários.

### Por que separar não dispensa a prova nativa

As três pendências literais do runner são um snapshot anterior ao fechamento011.
O QA011 availability/signals aceitou G4 **como composição scoped no freeze14**,
sem converter SQL/handoff exit1 parciais em full complete:true. A inspeção desta
missão verificou os JSONs originais na main read-only, seus hashes e os archives
156/160 arquivos, não só o texto do relatório. Native-layout cobre10 cenários;
availability acrescenta healthy/fault e SIGINT130/SIGTERM143 com drain/oracles.
Sinais não prometem cancelamento SQL ou rollback; COMMIT incerto não vira reversível.

Não existe identidade integral entre011 e022: **7/14 fontes iguais e7 diferentes**.
Executor evoluiu em015–017 e transaction recebeu generic type-only de metadata;
essas evoluções possuem fechamento próprio, não aprovação emprestada de011.
Executor/lease/transaction e quatro arquivos de scope/config/values foram agora
conferidos **7/7 iguais à baseline antes do código022**. §13.2 registra paths,
hashes, provas e limites para a próxima QA conferir a cadeia e o impacto atual.
Nem hash nem texto de status substituem execução faltante. Fonte ausente/drift ou
mudança pertinente sem prova exige finding e prova focal; não aprovação automática.

Portanto o comando mede regressão legado/contextual do composto atual; a QA final
decide explicitamente quais provas nativas anteriores pode reter com proveniência.
Não exigir campanha nativa011 inteira por inércia no executor não mudado por022,
nem declarar G4/AC8/G5/compatibilidade aprovados apenas porque esse comando retorna0.
Apagar exigência real, excluir oracle ou aceitar prova sem vínculo está fora desta
decisão e exige retorno consolidado ao usuário.

### Contrato de saída e região reaberta

- Novo `fullSqlCorpusCompleted` requer legado exato **e** matriz contextual íntegra.
  `contextSubsetCompleted` continua restrito ao modo contextual; demais seletores
  parciais preservam native1. Sinais conservam130/143; abort/erro/cleanup/resíduo,
  missing/extra/duplicata/wrong profile/environment/role/oracle nunca recebem0.
- `complete:false` e `fullG4Approved:false` permanecem globais. Claim full será
  `executor-sql-full-corpus-scoped-only-not-full-G4`; conclusão scoped explícita,
  três objetos blocked originais preservados com blockedScope histórico, e
  `nativeObligationsExecutedHere:[]`. Nenhum status nativo vira executado por esse
  report; `selectedCorpusBlockers` distingue falha real do corpus atual.
- Allowlist adicional **somente** `packages/tenancy/tests/sql-executor.integration.ts`
  (fechamento/report/import e witnesses read-only após awaits existentes), novo
  `packages/tenancy/tests/support/sql-corpus-completion.ts` (classifier puro privado)
  e novo `packages/tenancy/tests/sql-corpus-completion.test.ts` (oracles independentes).
  Glob confirmou destinos livres. Sem mudar casos/seletores/assertions/finally,
  SQL/roles/driver/executor, harness/fixtures, deps/config/manifests ou produção.
- Supervisor/run-tests/receipt/snapshot/emissão/checker permanecem; compile-checked
  só conserva a exceção literal `/context` de §12. Não recuperar receipt revogado
  para pular runtime1. Correção → snapshot integral fresco → QA agrupada independente
  uma vez, SQL full, depois HTTP/mesmo tgz consumer/example e preservação nativa.

Rejeitados exit0 incondicional, remoção de pendências, G4 PASS por soma histórica,
nova flag/CLI, kernel genérico e campanha nativa integral sem finding de impacto.
Não há nova funcionalidade, pin, requisito de performance ou relaxamento de qualidade.

Esta continuação Architect responde exclusivamente ao **finding novo F022-R4-01**.
Somente ADR0014/desenho022 escritos; sem delegação/compiler/gates/npm/install/SQL/
Docker/recursos, source/test fixes, story/ledger ou verdict próprio. Memória
consultada: **sim**, escopo explícito Nortrez/rls-drizzle, histórico reutilizado e
verificado em fontes; handoffs não consumidos. APIs externas não alteradas, consulta
grounded-docs dispensada para contrato interno/documentação. Parar após hashes dos
dois documentos; implementação/aceite/freeze continuam com seus proprietários.
