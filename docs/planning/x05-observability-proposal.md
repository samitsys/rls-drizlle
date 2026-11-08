# X05 — eventos, OpenTelemetry e métricas

**PROPOSTA / implementação NÃO AUTORIZADA.** Observação é opcional e não muda
autorização/isolamento. Aplicam-se C0 e gates do
[plano comum](x03-x05-conditional-roadmap.md).

## Objetivo, alternativas e limites

Observar lifecycle/contexto e falhas sem acoplar o núcleo a emitter, OTel SDK,
exporter ou serviço remoto. Alternativas: callbacks locais explícitos; adapters
opcionais (proposta preferida quando justificados); pipeline compulsório (não
recomendado por acoplamento, privacidade e falha operacional). Nomes públicos,
entrypoints, esquema de eventos e escolha de emitter permanecem por decidir.

Antes de desenhar API nova, reconciliar Observe019 da árvore principal, ainda não
incorporado nesta worktree: não duplicar seus accessors/hooks nem presumir QA da
composição. Separar o contrato já existente de observação da expansão proposta.

Não são objetivos: autorização por listener, auditoria durável, outbox, entrega
exactly-once, tracing automático de todo ORM/HTTP, instrumentação privada de driver,
collector gerenciado ou backend de métricas compulsório. Ausência de métricas de
pool é limitação honesta, não motivo suficiente para acrescentar dependência.

## Invariantes de privacidade, falhas e lifetime

- Ativação **explícita** por integração/sinal. Instalar peer ou existir span ativo
  não autoriza emissão nem inclusão de IDs. Root/d.ts funcionam sem peers físicos.
  Disabled não importa/emite/muta span por conveniência. Opt-in com erro de setup
  gera estado seguro/diagnóstico sanitizado, não estado parcialmente ativo oculto.
- Contratos de autorização awaited permanecem separados. Observer não autoriza,
  não recebe capability de bypass e não muda deny/missing em sucesso. Não usar
  listener para invalidação crítica ou efeito que exija confirmação transacional.
- Proposta de payload allowlist: códigos/tipos, operação e recurso estáveis,
  resultado e durações do lifecycle definido. Sem tenant/principal/contas/IDs
  literais, JWT/DSN, SQL/params, request/body, raw key, host/IP/user-agent/URL/stack
  por default; remover extras em runtime, não só por interface TypeScript.
- Dimensões multidimensionais015–017 não viram labels. Allowlist de rótulos estáveis
  e orçamento explícito de cardinalidade/tamanho/volume antes de implementação.
  Hash de ID continua correlacionável e de cardinalidade alta; não é anonimização.
- Preferir observers sem contexto de autoridade herdado; decidir execução neutra
  versus snapshot mínimo de correlação, sem replay de contexto autorizado. Trabalho
  tardio e detached promises têm limites explícitos; acesso protegido iniciado
  por listener deve obter autorização própria, não usar ALS ambiente como direito.
- Capturar throws/rejections **retornadas**, isolar observers e falha do próprio
  logger/exporter, preservar resultado/erro original e policy. Promises detached
  pelo consumidor não podem receber promessa de captura universal.
- Definir dispatch, ordem, reentrância, remoção/once e comportamento em falha;
  não copiar internals de emitter para alegar wildcard/once compatíveis. Features
  só serão anunciadas se API pública e testes reais as comprovarem.
- Backlog/buffer/deadline e shutdown limitados, com política de descarte reportável
  sem recursão. Flush best-effort não vira garantia de auditoria. Um callback
  síncrono arbitrário bloqueante não pode ser interrompido magicamente por timeout.
- Span cobre somente a região declarada (ex.: operação do executor ou resolução),
  não latência HTTP completa por fechar em next(). Termina uma vez em sucesso,
  throw/reject/cancel conforme contrato; falha start/end/export não mascara erro.
  Não alegar que retorno de Observable/thenable mede conclusão sem suporte real.
- Context manager/provider/exporter e conexões são consumer-owned salvo contrato
  contrário; não instalar global provider nem fechar SDK compartilhado implicitamente.

## Etapas propostas e rastreabilidade

IDs O* são lotes de planejamento, não stories.

| Etapa | Entrega / dependências | Aceite para promoção futura | Origem |
| --- | --- | --- | --- |
| O0 | Reconciliação Observe019, contrato de sinais/lifecycle/privacidade e ownership; C0 | Distinção controle/observação, schema mínimo, missing/invalid sem identidade rejeitada, disabled e limites explícitos | P1-64…66, P5-03/P5-11/P5-13/P5-16, P5-M04/M05 |
| O1 | Eventos locais opcionais e integração emitter se escolhida; O0 | Semântica documentada e testada em emitter real; isolamento de falha síncrona/async, payload runtime seguro e contexto tardio explícito | P5-12/P5-14/P5-15/P5-16, P1-65 |
| O2 | Adapter OTel opt-in; O0 | Sem peer/disabled/provider ausente/real, init atômico seguro, spans A/B sem contaminação e lifetime exato | P5-17/P5-19, P1-66, P5-M06/M07 |
| O3 | Counters missing/invalid e sinais justificados; O2 | Meter real, labels estáveis sem ID, contagens/durations corretas, overhead/volume apenas medidos sem SLA inventado | P5-18, P5-M04/M06 |
| O4 condicional | Métricas de pool do driver escolhido; demanda operacional + lane do driver | Fonte pública de cada valor/unidade e lifecycle; indisponível não vira zero; sem interceptar internals ou inferir pool PgBouncer do pg local | P5-20, P5-M10 |
| O5 | Consumer, exemplos, matriz e documentação; sinais promovidos | Mesmo tgz, root/types sem peers, provider/emitter reais, fault injection e cleanup; claims limitados | P7-24, P5-22, P5-M09, AC-F13 |

Eventos O1 e OTel O2 são independentes; não tornar um dependência obrigatória do
outro. O4 não é requisito para liberar eventos/counters. X03/X04 podem continuar
seguros sem X05; integrações observacionais futuras exigem testes de composição.

## Matriz mínima de testes futuros

1. **Privacidade:** canários em ID válido/rejeitado, dimensão contextual, headers,
   URL/query/path, key, SQL, erro/stack, resource e campo extra. Capturar todos os
   sinks (evento, log/fallback, span, métrica/export) e comprovar minimização real.
2. **Optional peers:** root/runtime/d.ts instalados sem emitter/OTel/cache; adapter
   habilitado com peer ausente versus desabilitado com peer presente. Não simular
   ausência só por mock de import; no provider é distinguido de exportação real.
3. **Eventos:** sync throw, rejected Promise retornada, logger falhando, múltiplos
   listeners, reentrância/ordem e variantes suportadas. Erro observacional não
   substitui erro de autorização/SQL/cleanup e não libera callback negado.
4. **Contexto:** emissão A/B/empty/bypass, microtasks/timers/external callback e
   trabalho após saída do caller. Nenhum evento concede privilégio administrativo;
   contexto de correlação não deve habilitar acesso tenant-scoped por acidente.
5. **OTel real:** provider/context manager com exporter em memória ou destino local
   descartável; spans/counters efetivamente coletados, parent correto e A/B
   concorrentes. API no-op ou objeto span isolado não prova emissão. Sem rede externa.
6. **Lifetime:** retorno síncrono, Promise success/reject, sync throw, thenable e
   Observable nos modos aprovados (demais explicitamente fora de escopo),
   cancel/deadline, end exatamente uma vez; falhas start/setStatus/end/export.
   Documentar instante de início/fim para não confundir resolução, tx e HTTP.
7. **Métricas:** known counts, unidades/durações, allowlist/cardinalidade sob volume
   controlado, descarte/backlog e shutdown finitos. Testar indisponibilidade de
   gauge/capacidade não implementada sem sintetizar zero saudável.
8. **Pool, só se promovido:** driver e pool reais, acquire/wait/release/timeout/
   reconnect/shutdown e ownership; comparar amostras com fonte pública conhecida.
   PgBouncer e postgres.js não herdam semântica de pg nem prova um do outro.
9. **Cleanup:** desregistrar listeners, spans abertos e recursos próprios segundo
   contrato, verificar processos/ports/buffers/exporters encerrados em setup-failure,
   erro e cancel. Não destruir provider/global/exporter do consumidor.

## Decisões abertas

- Quais sinais e necessidades operacionais justificam cada integração? Quais
  contratos Observe019 serão reutilizados após composição autorizada?
- Evento callback próprio ou emitter opcional? Dispatch síncrono versus fila
  limitada, isolamento de falha, contexto neutro/correlação e shutdown?
- Quais pins de API/SDK OTel/context manager/instrumentation/emitter e qual
  exporter local de teste são compatíveis com Node26.13.0/Nest vigente?
- Qual schema/allowlist, políticas de opt-in, retenção/correlação e limites de
  payload/cardinalidade/backlog/deadline? Nenhum número foi inventado nesta proposta.
- Métricas de qual pool, por qual API pública e com que problema comprovado?
  Sem fonte confiável, registrar unsupported em vez de inventar valor.

Nenhum SDK/emitter/provider/exporter instalado ou configurado nesta entrega.
Fontes, versões não selecionadas e gates históricos estão no plano comum.
