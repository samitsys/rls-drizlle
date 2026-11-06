# 011 — QA independente da evidência de rollback e da proposta diagnóstica

**04/11/2026 — Quinn (@qa). NEW: revisão documental/técnica por novo resultado runtime.**

## Parecer limitado

**Evidência íntegra e proposta coerente no escopo auditado; nenhum finding novo
acionável.** Não é PASS de produção, aprovação de AC3, aceite humano ou transição
de story. O AC3 vigente conserva o blocker de preservar o secundário não exposto.
Não é necessário repetir o probe para sustentar a conclusão delimitada já obtida.

Revisados somente o probe FINAL e a proposta FINAL de **90 linhas**, especialmente
linhas 54–75. Produção/testes staged não foram reavaliados, aplicados ou executados.
Eventual aceite humano posterior não é presumido nem aplicado por este parecer.

## Integridade e proveniência

| Input congelado | SHA-256 |
| --- | --- |
| `docs/implementation/evidence/011-native-rollback-observability.json` | `07f0c9ddba8b1327b0ae082cc9cd6c353e4686fd14e34801c221410b1153a5b3` |
| `docs/implementation/011-native-rollback-observability.md` | `c58d690b77e88aa5ef1e842a9be660fdf44e148ba03634abb1fb6411c549e821` |
| `docs/implementation/011-rollback-options.md` | `e8c41a9c73d034e5f09483ff389a3cfbece5c1812132ec0ca5d9507e5f0aa3ce` |

- Nove sources UTF-8 embutidos conferem seus hashes; seis inputs fechados conferem
  também com o checkout. O manifesto de **5.693 arquivos** confere integralmente
  com as dependências instaladas, sem arquivo ausente/divergente ou symlink final.
  Cinco hashes vendor e os dois hashes adicionais da proposta conferem.
- Pins observados: Node26.13.0, Drizzle1.0.0-rc.5, pg8.23.1, TS7.0.2,
  @types/pg8.23.1 e @types/node26.6.6. Cinco comandos nativos registrados: exit0.
  O tsc0 é **somente do helper pg-only**, com flags base preservados; não é tsc
  Drizzle/biblioteca aprovado. O `.mjs` é pesquisa JS original com imports públicos.
- Leitura estática delimitada confirma assinaturas públicas e a captura local de
  rollback em `node-postgres/session.js:78–84`; não foi executado source armazenado,
  nem usado Prisma, monkeypatch, query/session internals ou SQL de produção.

## O que a execução registrada efetivamente sustenta

- Controle: callback uma vez, BEGIN confirmado, SELECT1, setter LOCAL parametrizado,
  canário owned com RETURNING, work-throw antes do único ROLLBACK; encaminhamento,
  CommandComplete e ReadyForQuery **I** antes da rejeição pelo mesmo primário.
- Fault: mesma fronteira com Ready **T**; somente o frame simple Query exato de
  ROLLBACK foi retido, sem encaminhamento/confirmação. O primário voltou por
  identidade em **1202,148 ms**, com query_timeout=1200. A calibração pg standalone,
  em Pool/proxy próprios e sem BEGIN, observou `Query read timeout` em **1201,356 ms**.
- `probe.mjs:104–160` mantém framing/header, limites de buffers/frames/bytes e
  backpressure; `162–166/238–255` estabelece a barreira por eventos e throw, não
  sleep. O ramo hold não chama send para o frame e `168–177` o descarta sem flush.
  O contador `heldEverForwarded=false` foi confrontado com esse algoritmo, não
  tratado como prova isolada. TLS/startup não suportado ou extended rollback falham.
- O probe não escreve propriedades no primário nem fabrica secundário/AggregateError;
  `errorView` apenas lê. Identidade, campos próprios cause/errors/error e eventos
  client/Pool foram observados; não existe snapshot completo de todos os descriptors.
  Nenhum evento de erro consta até o cleanup, inclusive nos records finais.
- **O objeto secundário dentro da chamada Drizzle não foi observado diretamente.**
  Wire + timing + calibração sustentam o mecanismo; não transferem identidade/shape
  do erro pg direto ao Drizzle nem provam impossibilidade universal de API pública.
- Cleanup registrado: release(true) uma vez por lease experimental, três Pools e
  proxies fechados, buffers descartados; backend ausente antes do oracle fechado
  (`probe.mjs:294–295`), que confere 18 tuplas e catálogo contra baseline independente.
  No fault, é descarte/desconexão, **não execução do ROLLBACK retido**.
- Os records fecham os 74 filhos Docker e o check posterior cobre exatamente seus
  PIDs; grupos dos cinco comandos ausentes, três portas sem listener, container/rede
  removidos por IDs/ownership e TMP ausente. Conferência documental, sem novo check
  de serviços. Dumps privados Docker foram omitidos por desenho; contagens, fases,
  argv redigido, checks fechados e source preservado sustentam a auditoria limitada.
  Sinais/cancelamento não exercitados não são considerados aprovados.

## Coerência da proposta de AC3

O texto retira somente a obrigação diagnóstica de recuperar causa oculta. Mantém
primário e motivos distintos observáveis, agregação sem fabricação/mutação,
rejeição sem sucesso falso, zero retry e release-once. Falha/inconclusão anterior
ao release exige release(true); falha do release normal também rejeita, mas **não
permite segundo release(true)** nem descarte retrospectivo impossível. O desenho
FINAL, algoritmo 4–6, esclarece essa ordem. Pool do consumidor não é fechado.

Permanecem autorização antes de acquire, fail closed, preflight, GUC LOCAL
parametrizado, tx nativo/tipos, policies e confidencialidade. G3 permanece waiver
parcial das sete tuplas exatas, não PASS; G4/G5 continuam sem waiver. A proposta só
pode mudar o contrato após aceite humano explícito; nada aqui aprova candidato,
proteção RLS, Ready/Done ou suporte integrado.

## Execuções e limites desta revisão

[Registro QA](evidence/011-rollback-evidence-review.json): sete chamadas Python
read-only para inventário, records, sources, hashes e assertions, todas exit0.
A terceira recuperou seleção encoberta por output excessivo da segunda:
**falha própria de seleção de output**, não novo probe nem retrabalho de prompt.
Nenhum finding exigiu repetição de runtime/gate. Verificação final somente de
JSON/hash/fences/links e preservação dos inputs, sem suite ou compiler.

Zero DB/proxy/Pool/container/TMP ou filho persistente criado por esta revisão;
nenhum subagente, MCP midtask, install, rede ou recurso alheio alterado.
Memória consultada: **sim — contexto do coordenador reaproveitado; sem nova consulta MCP**.
