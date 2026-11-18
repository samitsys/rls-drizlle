# X02 — escopo aprovado e ponto de continuidade

**Estado: decisões iniciais aprovadas; desenho detalhado, stories e implementação
X02 ainda pendentes.** Este documento transporta o contexto solicitado pelo usuário
ao abrir uma worktree nova. Não é ADR final, story Ready, teste ou suporte novo.

## Local e base

- Worktree: `/workspace/operator/.local/share/opencode/worktree/a98b0a/x02`.
- Branch: `opencode/x02`.
- HEAD base: `cf8d84852bbb6355b2049d9a3b0c37747d123809`.
- Base efetiva: working copy de `x01-cli`, incluindo alterações não commitadas
  validadas de CLI/story021, patch de typings/story020 e manutenção documental.
  **Não é somente o conteúdo do commit HEAD.**
- Transferência byte-idêntica conferida no momento da cópia:27 arquivos rastreados
  modificados,55 untracked e seis cópias selecionadas de metadata/artefato histórico.
  [Manifesto do transporte](../implementation/x02-worktree-bootstrap.json).
- A origem `x01-cli` foi preservada; nenhuma integração com018/Nest ou019/Observe
  da árvore principal ocorreu. Ver [identidades das stories](../stories/README.md).

## Entendimento confirmado pelo usuário

Implementar **X02 completo, em etapas**, para a biblioteca reutilizável NestJS/
Drizzle/PostgreSQL, não uma aplicação de negócio:

1. Prepared statements além do subset já testado, com reconnect/eviction/reuse e
   troca de tenants demonstrados por driver/pooler.
2. Batch/pipeline somente onde houver API pública e mecanismo transacional seguro,
   sem fallback que simule suporte.
3. PgBouncer, modos/configurações explicitamente delimitados e testados.
4. Drivers **pg + postgres.js**, sem Neon HTTP/WebSocket nesta expansão.
5. Relações e objetos SQL além do subset inicial, com isolamento comprovado;
   desconhecido ou não comprovado continua explicitamente unsupported.

Prepared statements e relações já têm tipos/casos diretos no baseline; ampliar
garantias não significa reimplementar ou anunciar como ausente o que já existe.
Rastreio inicial: `docs/planning/scope-and-sequencing.md`, unidadeX02, e IDs X02
de `capability-disposition.tsv`; esses planos antigos não são prova de execução.

## Decisões registradas

| Decisão do usuário | Alternativas consideradas | Motivo/limite |
| --- | --- | --- |
| X02 completo, em etapas | Somente PgBouncer/prepared ou somente SQL | Não reduzir silenciosamente a expansão; fechar contratos por superfície |
| pg + postgres.js | Somente pg ou incluir serverless | Driver adicional opcional, sem serviços externos ou novos drivers implícitos |
| Adapters no pacote atual | Kernel transacional comum ou pacotes separados | Preservar executor pg validado e reduzir risco de refatoração; lifecycle de cada driver exige prova própria |
| Nova worktree para X02 | Continuar alterando x01-cli | Isolar o próximo trabalho e preservar as entregas anteriores sem commit/merge |

A abordagem aceita acrescenta integração opcional postgres.js por entrypoint
próprio, sem carregar o driver no root. Não foi autorizado substituir o executor
pg por kernel genérico, alterar seu contrato ou introduzir acoplamento obrigatório.
APIs, versões e arquivos concretos ainda serão definidos e validados no desenho.

## Restrições e premissas confirmadas

- Preservar Drizzle `1.0.0-rc.5`, Node26.13.0, pg8.23.1, TypeScript7.0.2 e demais
  pins atuais, strict/EOPTtrue/skipLibCheckfalse e correção explícita de typings.
- Escolher/documentar pins exatos de postgres.js/PgBouncer antes de instalar;
  não usar ranges/tags flutuantes nem presumir compatibilidade pelo nome do driver.
- Fail closed, autorização anterior ao efeito protegido, contexto SQL LOCAL na
  mesma transação/conexão e role runtime restrita. RLS não autentica principals.
- PostgreSQL real e recursos somente locais/descartáveis: A/B, missing/spoofing,
  concorrência, rollback, reconnect/reuse/eviction; cleanup ownership-bound.
- Sem SLA, meta de overhead, ganho de performance ou capacidade de escala inventada;
  matriz de concorrência limitada/reproduzível. Benchmark amplo é X06, não X02.
- Segurança, privacidade, confiabilidade e negativos são bloqueadores. Erros e
  cancelamento não justificam vazamento de contexto, sucesso falso ou resíduos.
- Manutenção e compatibilidade por driver/modo/configuração, com documentação e
  QA independente; o core não passa a depender obrigatoriamente dos dois drivers.
- Sem merge, alteração do consumidor NestJS externo, commit, push, PR, publicação ou recurso externo.

## O que foi transportado e o que não foi

Foi transportada a base versionável/WIP e um conjunto pequeno explicitado de
metadados históricos e do tgz020. **Não houve implementação X02**, instalação,
patch aplicado em dependências desta worktree, compilação ou teste aqui.

Não foram copiados `node_modules`, outputs `dist`/`.test-dist`, receipts de compiler,
`.env`, configurações pessoais nem a totalidade dos brutos/logs de QA. Os registros
copiados descrevem a execução histórica no local original, não nova aprovação X02.
Retentor completo das provas: `/workspace/operator/.local/share/opencode/worktree/a98b0a/x01-cli`.

Antes de futura execução, instalar a base normalmente no runtime pinado e aplicar
explicitamente o helper de typings conforme o [guia020](../implementation/020-types-patch-delivery.md).
Não copiar receipts, symlinks de dependências ou outputs para simular ambiente pronto.

## Próximo ponto de continuidade

1. Fechar o desenho técnico detalhado da abordagem aceita, consultando documentação
   das versões concretas e preservando o Decision Log acima.
2. Validar estruturalmente com PO/Architect e explicitar riscos/limites antes de código.
3. Preparar stories novas com IDs livres (022 em diante, reconferir concorrência),
   ACs, DAG e ownership por etapa. Não reabrir020/021 nem atribuir suporte aos probes.
4. Somente após desenho/stories prontos, implementar e obter evidência por etapa.

Memória consultada: sim — contexto X02 confirmado e baseline020/021/proveniência.
Documentação reutilizada nesta preparação: Drizzle1.0 (não prova do RC.5 exato) e
API OpenCodeV2 para worktree/sessão. As versões novas ainda não foram escolhidas.
