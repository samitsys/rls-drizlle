# QA 004 — Harness PostgreSQL descartável e privado

Data: **04/11/2026**. Revisor independente: **Quinn / @qa, GPT-6.1 Sol**.
Não implementei nem remediei o harness. **Gate PASS no recorte privado U02;
InReview → Done. Nenhum finding acionável aberto nesta revisão.**

**Não é PASS de RLS, executor de produto, compatibilidade ou consumer. G3 continua
BLOCKED; G4/G5 e story 005 não são aprovados por este parecer.**

## Escopo e método

Lidos AGENTS.md, Constitution, tarefa `qa-gate`, story 004, ADR 0003 integral nesta
sessão e novamente sua seção de harness, relatório, implementação, CLI, unitários,
scripts de execução/limpeza, manifests/configs pertinentes e os seis arquivos
históricos `004-harness-*`. A evidência de remediação foi tratada como dado, não
como autorização para repetir remoções. A autorização atual permite somente
conferir metadata dos IDs conhecidos e executar fixtures novas próprias.

Código foi revisado **antes** da lane real. Depois foram executados, sequencialmente,
lint/typecheck/test/build e a lane explícita, com Node26.13.0 absoluto e env npm
isolado derivado de `002-install.json`, sem executar install/ci. Também executei
35 unitários focais e dois probes próprios de sinais durante setup. Nenhuma fonte,
config, teste, dependência, manifest, lock ou outra story foi alterada por este QA.

Prova própria, comandos, versões, IDs, tempos e hashes em
[004-disposable-postgres-harness-verification.md](004-disposable-postgres-harness-verification.md).

## Incidente histórico: preservado, não apagado por testes verdes

1. Tentativas **1/2** falharam na verificação de NetworkID antes do start. A primeira
   não registrou seus IDs no relatório; a segunda os registrou e foi remediada por
   seus IDs exatos. Tentativa **3** falhou na lane filha sem handle que mantivesse
   o event loop ativo e não reteve o par da falha no relatório. Os exits1, códigos,
   flags de cleanup e bloqueador daquele momento **permanecem nos snapshots**.
2. A correção atual em `postgres-harness.ts:237–242` aceita NetworkID vazio somente
   no estado `created`, nunca iniciado, mantendo `HostConfig.NetworkMode` preso ao
   ID owned e todos os demais checks. Depois do start o NetworkID exato é exigido.
   O fake persistente reproduz `created/NetworkID:''` e o fluxo real foi reexecutado.
3. A lane filha atual mantém um `docker exec` assíncrono real pendente; notifica o
   pai somente após seu spawn. Unitários persistentes também aguardam startup de
   filho TERM-resistant antes de abortá-lo, e a lane real verifica exits/ausência.
4. A remediação administrativa posterior não é algoritmo automático de adoção:
   o coordenador identificou três pares com selector exato de owner e autorizou
   nominalmente seis IDs. A nova evidência registra 68 comandos, somente seis
   remoções exatas container→rede, revalidações e consultas de ausência. Não houve
   SQL, criação, start, prune ou limpeza ampla nessa continuação.
5. Conferi discovery↔remediação por IDs, timestamps, hashes de token/nome, imagem,
   tmpfs, rede exclusiva e loopback. Os hashes dos logs originais das tentativas
   1/3 coincidem exatamente com seus `stdoutAndStderr` preservados no JSONL.
   As seis buscas de eventos não encontraram `create` retido: **isso não reconstrói
   eventos faltantes nem prova que os primeiros relatórios já tinham os IDs**.
   A proveniência é a correlação explícita e a autorização atual, com esse limite.
6. Antes e depois dos testes próprios, conferi somente metadata: os seis IDs
   históricos conhecidos estão ausentes; o selector exato do owner retornou zero
   containers/redes. Nenhum recurso preexistente foi removido por mim. A ausência
   é limitada aos IDs/selector, **não inventário global do daemon**.

O bloqueador dos **resíduos conhecidos** está resolvido por essa evidência
administrativa e contrachecagem, não pela existência de testes posteriores verdes.
As falhas históricas continuam sendo falhas, sem reclassificação retroativa.

## Rastreabilidade AC1–8

| AC | Código e prova conferidos | Conclusão |
| --- | --- | --- |
| 1 | TS privado sob tests, imports somente Node, ESM/NodeNext/strict/skipLibCheck false; pacote distribui somente dist de src. `spawn` assíncrono, shell:false, docker absoluto, SQL fechado por stdin, psql -X/-w/ON_ERROR_STOP, parsing estrito. | Atendido |
| 2 | Token de ownership de 24 bytes aleatórios, nomes novos, intenção/IDs registrados antes da próxima fase; pin de imagem SHA-256 local, --pull=never, PG18 tmpfs no diretório raiz correto, sem bind/volume/host socket e porta loopback dinâmica. Sete pares novos desta revisão removidos. | Atendido |
| 3 | Socket local por OS userInfo/realpath, identidade Desktop conferida, config Docker temporária vazia, env literal de cinco chaves; --host explícito. CLI recusa argv externo antes de Docker. Inspect completo antes de queries/removes; endpoint privado só deriva do recurso criado. | Atendido |
| 4 | Psql TCP direto como fixture_app, session_user=current_user, não admin→SET ROLE. Flags/ownership/memberships/grants efetivos validados; conexão admin separada para setup/oracle. Login não é prova do caminho de um driver no host. | Atendido |
| 5 | try/finally cobre aquisição parcial, readiness/setup/work; abort impede fases normais, filhos terminados/aguardados, cleanup sem signal abortado e erro propagado. Queries/cleanup exigem ownership; ausência exata e handlers removidos. Sinais próprios durante setup e lane durante work retornam 130/143, com teardown. | Atendido |
| 6 | Dois runs chegam à barreira, com IDs/portas/senhas diferentes; oracle B executa depois do teardown A. Expected A/B/C definido antes da leitura, tuplas completas, admin separado; linha extra owned gera ORACLE_MISMATCH deliberado. | Atendido |
| 7 | 35 unitários com recusa zero-SQL/remove em metadata corrompida, falhas por fase, resposta perdida, oracle inválido, cleanupError, limites/filhos e canários. Lane real de setup-failure/SIGINT/SIGTERM passa suas assertions de falha esperada e ausência própria. Mocks não foram contados como banco. | Atendido |
| 8 | Script privado test:harness explícito, sem novos exports/deps/workspace; ausência de pré-requisito falha pelo fluxo de erro, sem skip. Quatro gates e lane repetidos pelo QA, root manifest/lock preservados. | Atendido |

### Fronteiras de segurança operacional

- `verifyNetwork`/`verifyContainer` revalidam labels, IDs, nomes, imagem, NetworkMode,
  associação exclusiva, mounts e bindings antes de query e remoção. Resposta de
  criação perdida é reconciliada somente pela intenção/nome/token exatos e depois
  revalidada, não por descoberta genérica de órfãos. Falha de ownership impede SQL
  **e** remoção, mesmo que isso deixe resíduo a reportar.
- Readiness faz query admin real ao database esperado e exige PostgreSQL18.6.
  Deadline monotônico 45s (opção privada 1–120000ms), subprocesso10s, cada comando
  cleanup até20s, saída combinada1MiB; TERM e KILL do filho CLI após500ms, aguardando
  close. Os retries de readiness podem registrar exits SQL2 enquanto o servidor
  inicia; isso não é erro global suprimido ou SQL de produto aprovado.
- O pai de lanes negativas tem deadline120s e envia TERM para preservar finally;
  não mata arbitrariamente o processo dono do DB com KILL. Não há promessa de
  teardown sob SIGKILL/crash de host/daemon, nem cancelamento SQL universal.
- O oracle compara exatamente três tuplas ordenadas, incluindo valores/sentinelas,
  não só contagem ou ausência de linhas estranhas. A contraprova é uma mutação
  explicitamente esperada no recurso novo owned; somente sua detecção é verde.
- `safeCode` não copia erro/argv/SQL externo. Logs reais não retêm passwords,
  token de ownership, dataset privado, inspect/env bruto ou canários. Queries
  ficam dentro dos containers novos desta revisão; metadata externa nunca fez SQL.

## Resultado próprio e limites finais

Quatro gates raiz **exit0**, **179 pass / zero fail/cancelled/skipped/todo**;
unitários focais harness **35/35**; lane real **exit0**, dois runs e três negativos
com exits esperados **1/130/143** e ausência confirmada. Probes QA adicionais de
SIGINT/SIGTERM durante setup: **130/143**, CANCELLED, cleanup sem erro e ausência
de seus dois pares. Sete pares novos, 14 IDs próprios ausentes; seis IDs históricos
também ausentes. Os 20 inputs específicos de fonte/config/evidência acompanhados
permaneceram byte a byte iguais durante esta revisão.

O fan-in histórico170 permanece preservado. A suíte atual179 tem 77 entradas005
em vez de68; o único hash divergente dos17 inputs históricos é o validator005,
não o harness. Esta revisão **não avaliou nem aprovou as correções005**. Totais de
regressão, unitários e probes repetidos não são somados como provas SQL/RLS.

Sem findings abertos no recorte entregue. A limitação de eventos históricos e os
limites macOS/Desktop/imagem fixa/cooperatividade dos workflows fechados estão
explicitados; nenhum suporte universal foi concedido. CodeRabbit não executado
por ausência de Git/config habilitada, conforme a story; não é resultado limpo.

Gate: [004-disposable-postgres-harness.yml](gates/004-disposable-postgres-harness.yml).
O digest do gate identifica a story final após Status/QA Results/Change Log/File List.
