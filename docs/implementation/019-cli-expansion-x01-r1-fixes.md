# 019/X01 — delta de produto após QA R1

Data: **06/11/2026**. Estado: **correções em fonte congeladas para QA R2**.
Não é resolução aprovada pela QA, PASS, Done ou transição da story.

## Proveniência e escopo

Retomada do mesmo autor por **finding real**, não repetição da implementação.
WT exclusivo: `/workspace/operator/.local/share/opencode/worktree/a98b0a/x01-cli`.
Finais R1 lidos integralmente, sem alterar seus bytes:

- `docs/qa/019-cli-expansion-x01-review.md`, SHA256
  `ed3e767486bfae9276b0bdaaf9a56c12b4993edcbad54927caca684ea9102336`.
- `docs/qa/evidence/019-cli-expansion-x01.json`, SHA256
  `ebb98de95db5d40e29ff6b090226388f7aaa7e410526a50565dd8f20a00a525c`.

R1 registrou lint1/cinco warnings, typecheck1/exatos quatro TS2420, units1043/1043,
build wrapper0/checker1/emitter2 e PG36/53/native1. São **resultados da QA R1**,
não reexecutados nem reclassificados por este delta. A falha PG revogou o receipt;
nenhum receipt foi restaurado, nenhum output recompilado e nenhum tgz X01 produzido
nesta remediação. Doctor/consumidor/exemplo continuam sem evidência nova aqui.

## Inventário completo de findings e tratamento

| Finding / recorte | Alteração do autor | Estado nesta entrega |
| --- | --- | --- |
| X01-R1-01 HIGH | `probe.ts`: ACK esperado passa de `LOCK TABLE` para **`LOCK`**, conforme `result.command` de pg8.23.1 | FIXED_IN_SOURCE_PENDING_QA |
| X01-R1-02 LOW — produto/no-unsafe-finally | `artifact-files.ts`: registra falha de close no finally e propaga erro depois dele | FIXED_IN_SOURCE_PENDING_QA |
| X01-R1-02 LOW — produto/no-useless-spread | `session.ts`: `Promise.allSettled(pending)` consome o Set diretamente | FIXED_IN_SOURCE_PENDING_QA |
| X01-R1-02 LOW — três paths de testes | `tests/support/rls-fixture.ts`, `cli-x01-fixture-cases.ts`, `cli-x01-installed.ts` | DEFERRED_TO_EXISTING_OWNERS; correções paralelas, sem escrita desta sessão |

### ACK exato, sem relaxamento

O SQL `LOCK TABLE ONLY ... IN ACCESS SHARE MODE` permanece **idêntico**.
O comparador de ACK em `session.ts` continua exigindo igualdade exata; não aceita
lista alternativa, não ignora resposta e não remove lock/guard/recheck. O delta
ajusta somente o token esperado ao comportamento do driver realmente escolhido.

Reutilizada a consulta grounded-docs da QA para o fonte exato:
https://raw.githubusercontent.com/brianc/node-postgres/pg%408.23.1/packages/pg/lib/result.js
O driver extrai a primeira palavra do CommandComplete. Não há API externa nova,
nova dependência ou necessidade de repetir consulta válida desta mesma tarefa.

### Close/finally: sem erro primário mascarado

O `finally` continua tentando `file.close()` em todos os resultados de write/sync.
Sua captura agora apenas marca `cleanupFailed` e `closeFailed`; não lança erro de
dentro do finally. Após um write/sync bem-sucedido, `closeFailed` lança o mesmo
`LocalFileError('execution', true)` **fora** do finally e antes da publicação.
Se write/sync já falhou, sua exceção sanitizada continua a propagar após o finally;
uma falha simultânea de close marca cleanup falho sem substituir esse erro primário.

Análise estática dos caminhos, **não teste executado**:

| Write/sync | Close | Resultado pretendido preservado |
| --- | --- | --- |
| sucesso | sucesso | segue para promoção após closes |
| sucesso | falha | erro operacional e cleanup falho; não publica nem reporta0 |
| falha | sucesso | erro primário sanitizado de write/sync preservado |
| falha | falha | erro primário preservado; cleanup falho também registrado |

Staging owned, unlink/rmdir, estados de arquivo, precedências de partial/cancel,
privacidade e canários não foram alterados. A drenagem de promises continua sendo
aguardada: allSettled recebe o mesmo conjunto de promises sem criar array redundante.

## Freeze e limites

Somente três fontes e estes dois novos registros de remediação foram escritos.
Docs/evidence Dev originais permanecem congelados R1; sem edição de testes,
goldens, outros módulos CLI, story/ledger/QA, configs, manifests, lockfiles ou pins.
Nenhuma escrita em parent/Nest018/consumidor externo. Não foram criados recursos externos.

Hashes antes/depois e comandos NOT_EXECUTED estão em
`docs/implementation/evidence/019-cli-expansion-x01-r1-fixes.json`.
Nenhum gate, compiler, teste focal, produto, PostgreSQL, Docker, instalação,
consumidor, commit, push ou PR foi executado. Apenas leitura, busca de memória,
hashes, patches e validação estática do registro JSON.

QA independente deve reavaliar o delta agregado em R2, usando os positivos e
faults existentes, depois das correções dos outros owners. Não se adicionou teste
novo nem se enfraqueceu assertiva para contornar a falha. Nenhum resultado R2 foi
inventado; a correção funcional de ACK e os dois warnings locais ainda exigem QA.

Node26.13.0/pg8.23.1/PostgreSQL18.6 e pins DrizzleRC.5/mysql2dev preservados.
strict/EOPT/skipLibCheck:false, quatro TS2420/native1 e emissão condicionada/native2
continuam os mesmos; não é TSC strict PASS nem waiver de lint/G4/runtime/cleanup.

Skill `apply-qa-fixes` carregada. O arquivo task referenciado pela skill não existe
na árvore framework deste WT; registrada essa falha de localização, sem procurar
ou alterar o parent. As instruções explícitas desta remediação prevalecem sobre
rerun autoral de gates e edição da story sugeridos pela skill.

**Memória consultada: sim** — query focal R1, contexto desta mesma sessão e finais
QA acima. A busca não trouxe prova específica adicional; não foram usados resultados
antigos como aprovação nem retomadas frentes paralelas. Uma execução de remediação
por findings reais; nenhuma repetição de gate/teste ou reconstrução de cleanup R1.
