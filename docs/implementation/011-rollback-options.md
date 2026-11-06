# 011 — Opções após a prova de observabilidade do rollback

**04/11/2026 — Aria (@architect). Parecer técnico, não aprovação/QA.**
Motivo novo: resultado runtime FINAL; nenhum probe, compiler, DB ou instalação novo.
Não altera AC3, story, staged, contrato FINAL, pins, source, G4/G5 ou autorização.

## Evidência e inspeção pública delimitada

[Probe FINAL](011-native-rollback-observability.md) e [JSON](evidence/011-native-rollback-observability.json),
SHA-256 `07f0c9ddba8b1327b0ae082cc9cd6c353e4686fd14e34801c221410b1153a5b3`:
controle com ROLLBACK confirmado; fault retido 1202 ms devolveu o mesmo primário;
pg direto devolveu `Query read timeout` em 1201 ms; discard/oracle18 confirmados.
Limite de observabilidade nesse caso, não impossibilidade universal de API pública.

Inspeção read-only instalada: **Drizzle1.0.0-rc.5, pg/@types/pg8.23.1**:

- `node-postgres/driver.d.ts:11–16` e `session.d.ts:28–32`: factory/transaction
  públicas preservam tx nativo; não expõem callback/canal de erro secundário de rollback.
  `PgTransactionConfig` (`pg-core/session.d.ts:18–30`) não oferece essa opção.
- Client `error` e Pool `error` são eventos públicos (`@types/pg/index.d.ts:292–297,
  345–346`), mas não há contrato de emissão de **todo** erro de query/rollback.
  `pg/lib/client.js:702–735` entrega query_timeout à callback/Promise da query;
  o probe já demonstrou ausência desses eventos antes de cleanup no caso ensaiado.
- `notice` (`index.d.ts:296`, `client.js:539–540`) recebe aviso do servidor:
  não é canal contratado para timeout local ou causa retida pelo ORM.
- `Logger.logQuery(query, params): void` (`drizzle-orm/logger.d.ts:3–5`) não recebe
  erro/resultado nem hook assíncrono de rollback; ativá-lo contrariaria o recorte
  sem logger e aumentaria exposição de SQL/params. Não é solução diagnóstica.
- `pg.Query` expõe eventos próprios, mas obter/substituir a query criada pelo ORM
  exigiria interceptação não autorizada. `getTransactionStatus()` só informa estado,
  não recupera o objeto de erro; `rollback(): never` não expõe rejeição secundária.
- NodePgTransaction exportada não basta: constructor herdado exige PgDialect,
  PgAsyncSession, nestedIndex e parseRqbJson (`pg-core/async/session.d.ts:36–42`).
  Não foi identificado contrato documentado de montar essa composição para adotar
  BEGIN manual e preservar lifecycle nativo. Não tratá-la como solução aprovada por
  constar em declarations; não acessar campos/session internos nem forjar tx.

**Não foi identificado caminho público qualificado dentro das restrições atuais.**
Isso é conclusão da superfície inspecionada + prova existente, não alegação universal.
Hashes de client.js, @types/pg/index.d.ts e driver/session.d.ts coincidem com o JSON.
Proveniência adicional: logger.d.ts SHA-256
`911f1e3ccd7bb858bd7c5c7543a8b01d738b617540f8c1da4bae19b7f9ea26ca`;
pg-core/async/session.d.ts SHA-256
`bb871fa782cd209740c419134715a26db32dc289f5940082348b1f38eb181de5`.

## Três caminhos concretos

| Caminho | Consequência e autorização |
| --- | --- |
| **1. Manter AC3 exato** | **Regra vigente:** ramo de preservação do secundário oculto permanece bloqueado. Aguardar solução upstream compatível/alternativa pública demonstrada. Troca do pin exige nova decisão explícita e validação; não adotar versão automaticamente nem prometer data de correção. |
| **2. Refinar somente a garantia diagnóstica** | Preservar todos os erros observáveis e declarar o limite do secundário ORM oculto. Permite avaliar o candidato sem exigir observabilidade inexistente no caminho ensaiado, **somente após aceite humano explícito do texto abaixo**. Não aprova implementação, segurança, G4/G5 ou skips. |
| **3. Instrumentação/adapter/patch/interceptação** | Query interception, driver hooks, monkeypatch, session internals, logger instrumental ou construção manual não documentada mudam restrições. **Não adotar** nem vender como atalho viável no escopo atual. Precisariam decisão explícita sobre o mecanismo e prova separada, sem presumir autorização ou êxito. |

## Texto exato proposto para AC3 — NÃO vigente sem aceite humano

> **Lease/lifecycle/error.** Finally externo inclui construção Drizzle e BEGIN.
> Sem client adquirido, zero release; após aquisição, release uma vez: normal
> somente em sucesso confirmado, release(true) para unidade falha ou inconclusiva.
> Falhas observáveis de callback, SQL, BEGIN, commit, rollback, conexão e release
> rejeitam a operação. Preservar o primário e todas as falhas distintas observáveis
> de transação/cleanup, usando AggregateError quando houver múltiplos motivos,
> sem substituir causas, fabricar secundário ou converter erro em sucesso.
> A RC.5 pode ocultar o secundário de rollback: sua preservação não é garantida
> quando as APIs públicas usadas não o expõem; documentar essa limitação e a prova.
> Falha de release também rejeita, sem segunda tentativa de release. Não fechar
> Pool do consumidor, fazer retry ou prometer rollback após COMMIT indeterminado.
> Manter seam privado tipado, sem monkeypatch/internals/API permissiva. Provar
> release-once, agregação dos erros observáveis e descarte; preservar confidencialidade.

O refinamento retira **apenas a obrigação diagnóstica de recuperar uma causa oculta**.
Não dispensa falhas de rollback observáveis, lease fail closed, autorização antes
de acquire, preflight, setter parametrizado LOCAL, callback nativo/tipos ou policies.
Matriz SQL/RLS G4 e artefato/consumidor G5 continuam integralmente obrigatórios;
sem waiver, skip, sucesso fictício ou serialização/log automático de causas privadas.
G3 continua parcial7, sem relaxar flags/pin. Nada rediagnostica o candidato staged.

## Recomendação e decisão indispensável

**Recomendo tecnicamente o caminho2**, por separar diagnóstico possível de segurança
exigida, mas o requisito humano atual é mais forte: até aceite, vale o caminho1.
Qualquer futura alternativa pública deverá ter fonte/assinatura sustentáveis e
prova específica autorizada antes de uso; não repetir a calibração já suficiente.

**Pergunta ao usuário:** “Você aceita o texto proposto de AC3, limitando a agregação
a erros observáveis e declarando o secundário de rollback oculto pela RC.5,
sem dispensar descarte/fail closed, isolamento G4 ou pacote consumidor G5?”

Criado somente este documento (≤100 linhas); sem source/staged/QA writes, TMP,
recursos, spawn, MCP midtask ou autoaprovação. Execução nova por evidência runtime.
Memória consultada: **sim, contexto coordenador/probe FINAL reaproveitados**.
