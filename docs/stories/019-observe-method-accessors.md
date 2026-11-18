---
story_id: "019"
depends_on: ["018"]
executor: "@dev"
quality_gate: "@qa"
quality_gate_tools: ["method-wrapping-get-trap", "library-gates", "real-observe-consumer-bootstrap", "exclusive-postgres-http-rls"]
preparation_readiness: "GO_PO_APPROVED_PROPOSAL_READY_TO_APPLY"
delivery_readiness: "QA_ACCEPTED_DI_OBSERVE_CONSUMER_AND_LOCAL_SYNC"
---

# 019 — Accessors readonly para instrumentação Observe

## Status

Done

**Review → Done — 06/11/2026, coordenador:** [QA019 independente](../qa/019-observe-method-accessors.md)
aprovou AC1–5:1085/1085 da lib,180 units+1 contrato+84 integrações+3 variante no
consumidor, incluindo Observe real sem workaround e HTTP A/B/A200 pela transaction
instrumentada. F1 fechado neste artefato; não é TSC strict PASS (native1/exatos4).
AC6 concluído pelo coordenador após aprovação: sync gerenciado native0, import em
novo processo0,58/58 outputs idênticos ao tgz validado `eac4c429…70d49`, lock efêmero
ausente e161 inputs preservados durante a promoção. Sem restart/deploy/commit/push.

**InProgress → Review — 06/11/2026, coordenador:** accessors e regressão congelados;
QA independente executará os gates e o consumidor, sem aprovação pelo autor.

**Ready → InProgress — 06/11/2026, coordenador:** delta Dev019 em aplicação.

**Draft → Ready — 06/11/2026, coordenador:** proposta aprovada pelo usuário e
validada por PO; dependência018 Done no recorte histórico conferida.

**PO — 06/11/2026: GO para aplicar a proposta explicitamente aprovada pelo usuário
(“aplique”).** Não há decisão arquitetural estrutural nova nem dependência de novo
Architect. O adendo de implementação ao ADR0011 cabe ao coordenador, que conduz
`Draft → Ready → InProgress → Review → Done`. Este GO não é QA ou aceite do consumidor.

## Story e origem

Como mantenedor, quero expor os métodos instrumentáveis por getters readonly que
retornam funções estáveis em closure, mantendo `Object.freeze`, para permitir o
wrapping de métodos do Observe sem violar invariantes de `Proxy.get`.

Finding real **F1** em [QA018 consumidor NestJS externo](../qa/018-external-consumer-validation.md):
Observe0.3.22 substitui a função de uma data property congelada do registry e causa
`TypeError` em `reserve`. Bootstrap falhou com e sem workaround; os proxies vazios
da018 não cobriam esse comportamento. [018](018-private-nest-registration.md)
permanece Done somente no recorte DI/unidades, sem aprovação retrospectiva Observe.

Aplicar exatamente a proposta aprovada: getters readonly para `reserve`, `register`,
`onApplicationBootstrap`, `onModuleDestroy` e `transaction` legacy/context; funções
estáveis sem `this`, capacidade local fora do DI e objetos ainda congelados.
Sem novo token público, API, pin, dependência ou mudança de SQL. Preservar o
[ADR0011](../decisions/0011-private-nest-registration.md) e a admissão do
[ADR0010](../decisions/0010-mysql2-and-undefined-type-admission.md).

## Acceptance Criteria

- [x] **AC1 — Delta restrito de descritores.** Os seis métodos acima são accessors
  próprios, sem setter, cujo getter devolve a mesma função em leituras repetidas
  do objeto original. Registry e executores permanecem `Object.freeze`; nenhuma
  função depende de `this`. Capacidade continua local à execução da factory e não
  trafega no DI. Preservar assinaturas, inferência e superfície pública existentes.
- [x] **AC2 — Regressão do get trap.** Em `nest-module.test.ts`, usar proxy com
  `get` que efetivamente substitui métodos por wrappers, incluindo registry/hooks e
  `transaction`, em legacy/context sync/async. Verificar forwarding de argumentos,
  retorno/Promise e throws síncronos sem transformá-los em rejeição assíncrona.
  O teste deve detectar o descritor frozen anterior, não apenas envolver o objeto
  em proxy vazio. Não acrescentar unwrap, exclusão de instrumentação ou workaround.
- [x] **AC3 — Invariantes018 preservados.** Sob wrapping, manter duplicados e mistura
  legacy/context sync/async, reserva eager independente de request scope, emissão
  única/negativos de falsificação e forwarding, contexts independentes e falha/close
  durante await. Eager continua recusando sincronamente antes de authorizer,
  callback/acquire; closed não reabre. Pool continua consumer-owned. Sem relaxar
  testes existentes ou ampliar confiança para instrumentadores hostis.
- [x] **AC4 — Uma rodada QA da biblioteca.** No freeze corrigido, QA independente
  executa lint/typecheck/test/build uma vez, com flags/negativos existentes. Registrar
  typecheck native1 e somente os quatro TS2420 exatos admitidos; emissão condicionada
  conserva emitter2. Não reportar TSC PASS, suprimir erros ou alterar pins. Uma
  nova rodada exige finding aberto ou código novo, sem novos probes/pesquisa.
- [x] **AC5 — Consumidor real antes de sync.** Gerar artefato local novo dos outputs
  corrigidos e registrar digest; validar esse mesmo artefato em cópia isolada do
  consumidor com common/core12.3.3 e Observe0.3.22 reais. Bootstrap com
  `ObserveInstrument` deve concluir **sem workaround/skip específico RLS**, seguido
  de HTTP/RLS contra PostgreSQL exclusivo, role runtime restrita e políticas reais.
  Reutilizar harness/coletores existentes; conferir exit nativo e assertions, sem
  aceitar `success:true` com bootstrap pendente. Fechar F1 somente com essa evidência;
  DI-only não prova compatibilidade Observe nem isolamento SQL. Cleanup e ausência
  de resíduos próprios são verificados na mesma execução.
- [x] **AC6 — Sincronização condicionada e WIP preservado.** Somente após AC4/5
  aprovados, sincronizar localmente o pacote gerenciado no consumidor NestJS externo a partir do
  artefato validado, verificando os bytes no destino autorizado. Vendor, manifests
  e lock permanecem inalterados, assim como auth e todo WIP concorrente do consumidor.
  Não editar checkout de aplicação, reiniciar app, fazer deploy, publicar ou push.
  Se houver conflito com WIP ou destino não delimitado, parar antes de escrever;
  registrar limite, não corrigir código de negócio para aprovar a biblioteca.

## Tasks / Subtasks

- [x] SM/PO: preparar story corretiva e registrar GO da proposta aprovada.
- [x] Coordenador: adendo de implementação ao ADR0011 e transições de status.
- [x] Dev: aplicar accessors e regressão nos dois arquivos de código permitidos.
- [x] QA: uma rodada library, novo artefato e validação real focal do consumidor.
- [x] Coordenador: conferir aprovação antes do sync local gerenciado e reconciliar
  checklist/File List; não repetir gates no fechamento documental.

## File List e ownership

**Criado nesta preparação:** `docs/stories/019-observe-method-accessors.md`.

**Delta de código autorizado para Dev:**
`packages/tenancy/src/nest/module.ts` e
`packages/tenancy/tests/nest-module.test.ts`.

**Somente coordenador:** adendo em `docs/decisions/0011-private-nest-registration.md`
e seu registro de execução. Story018 não é alterada nesta preparação. Evidências
de QA seguem o fluxo existente; sem novos artefatos administrativos/probes aqui.

**Evidência019 prevista:** `docs/qa/019-observe-method-accessors.md` e raws locais
ignorados em `docs/qa/evidence/019-observe-method-accessors/`. Registro do coordenador:
`docs/implementation/018-external-consumer-validation.md`.

**File List final:** os dois fontes/tests autorizados; esta story; adendo
`docs/decisions/0011-private-nest-registration.md`; `README.md`, `docs/architecture.md`,
`docs/security.md`, adendo histórico `docs/stories/018-private-nest-registration.md`;
registro e relatório acima. Raws ignorados incluem `promote.mjs`,
`promotion/00-preflight-stop.json` e `promotion-2/00-preflight-comparison.json`,
`01-sync.json`, `02-import.json`, `03-verification.json`. Nenhum fonte de consumidor NestJS externo
editado. Instalação durável em seu node_modules é intencional, não resíduo.

## Dev Agent Record

06/11/2026 — principal: funções estáveis em closure com accessors próprios sem
setter nos quatro métodos do registry e em transaction legacy/context; freeze e
binding privado preservados. Instrumentação DI agora usa get trap com wrappers
por padrão, checa descritores/estabilidade/imutabilidade e preserva lanes de
forwarding simples nos quatro entrypoints. Contraprova sintética exige TypeError
no descritor anterior e verifica args/Promise/throw síncrono na forma nova.
Sem API/dependência/flags/pipeline/SQL novos. Grounded-docs Nest12.3.3 e
Observe0.3.22 reaproveitados da tarefa atual. Gates não executados pelo autor.

## QA e entrega

QA019 é a aprovação independente do código e consumidor; todos os `.d.ts` são
byte-idênticos à V1 e57/58 outputs não mudaram (somente nest/module.js mudou).
Freeze integral: `b8059cb65bf49f45063511701a3404e4bcf7fb8f962aa7aa5d5ca66c608be74c`.
Tgz: `eac4c42926f1bd2125a3f322b83b10afdbdbbdc8517f5c5668f7641bb7c70d49`.
Sync pelo entrypoint existente recompila seu snapshot condicionado; verificação
posterior dos58 outputs prova identidade dos bytes instalados com o artefato QA.
Não é novo gate nem teste do banco compartilhado; não modifica vendor/manifest/lock.
Primeiro preflight interrompido antes de sync por quatro scripts QA opt-in adicionados
externamente ao manifest raiz; diff foi revisado, só esse hash administrativo foi
admitido. Nenhum input runtime mudou, sem rerun artificial dos gates aprovados.

## Validação PO / riscos

**GO:** escopo pequeno, solução já aprovada, ACs objetivos e sequenciamento claro;
sem bloqueio para aplicar após transição pelo coordenador. Riscos focais: wrappers
alterarem Promise/throws e confundir testes DI com bootstrap Observe real. F1 e
sync continuam pendentes até QA; não se promete compatibilidade com qualquer proxy.
CodeRabbit, se disponível no fluxo existente, é complementar, sem nova rodada ou
subdelegação nesta preparação.

Memória consultada: sim — contexto012/ADR0010 recebido do coordenador e finding F1
reaproveitados. Grounded-docs já consultado na tarefa para common/core12.3.3 e
Observe0.3.22, conforme delegação; sem nova pesquisa. Nenhum código, gate,
instalação, runtime, banco ou sync executado por SM/PO.
