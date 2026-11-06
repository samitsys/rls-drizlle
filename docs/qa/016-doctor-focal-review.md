# QA016 — Q1 focal: admissão CLI e execução offline

**Veredito: PASS_SCOPED_FOCAL_CLI.** Data: 05/11/2026. Sem findings do produto nesta lane. Story016 permanece **InProgress**, sem alteração de status ou aceite integral de ACs.

## Escopo e independência

QA independente da autoria D1 (`ses_e5278b571ffeFSVL72AakvRAi6`), sem subagentes e sem corrigir source. Antecipação autorizada pelo usuário/coordenador, não rodada dos gates comuns015/016/017. Escrita no repositório restrita a este relatório e [evidência JSON](evidence/016-doctor-focal-review.json).

Lidos ADR0009, desenho015 integral (incluindo §§5/6/9), relatório D1 integral, constitution e contratos CLI congelados em `argv.ts`, `output.ts`, `main.ts`, `index.ts` e parsers. `docs/planning/cli-contract.md`, README após a leitura inicial e demais arquivos de T/I em autoria não foram usados como inputs da execução. Nenhuma leitura da árvore de origem externa, fixtures T ou outputs compartilhados.

## Admissão rigorosa

- Node **v26.13.0** por caminho absoluto; TypeScript **7.0.2**; `pg`/`@types/pg` **8.23.1**; Drizzle **1.0.0-rc.5** exato.
- Snapshot físico owned, criado por `mktemp -d`, com **todos os 13** `packages/tenancy/src/cli/*.ts`. Imports estáticos/dinâmicos do grafo registrados; nenhum transitivo source fora do CLI foi necessário. O `--listFiles` confirmou todos os13, entre225 arquivos totais. Nenhum import removido ou transformado.
- Cópia física de `node_modules`: **9807 arquivos**, mesmo SHA-256 agregado antes/cópia/depois. Os três symlinks foram revalidados dentro do snapshot, inclusive o workspace local; nenhum link para dependências/source mutáveis da worktree.
- Todos os **nove hashes D1.freezeSha256** conferidos antes/depois da cópia; os13 fontes, manifests/lock e config base permaneceram idênticos também antes do cleanup.
- Config focal estende a **cópia integral** de `tsconfig.base.json`; preserva `strict:true`, `exactOptionalPropertyTypes:true`, `skipLibCheck:false`, `noEmitOnError:true`, NodeNext e ES2024. Sem waiver, shim, supressão ou relaxamento.
- Invocação válida: `node node_modules/typescript/bin/tsc -p packages/tenancy/tsconfig.q1.json --pretty false --listFiles --listEmittedFiles`, no snapshot, com Node26 explícito: **exit nativo0, zero diagnósticos, stderr vazio, 13 ESM emitidos**. Não é resultado do typecheck integrado/G3.

## Execução offline: 68/68

Cada caso iniciou o `main.js` ESM realmente emitido em processo filho, com ambiente mínimo próprio; todos terminaram normalmente. Fixtures JSON foram criadas pelo QA somente no snapshot, sem depender de T.

Cobertura focal:

- Help global/doctor e `--json --help` textual; flags desconhecidas/duplicadas, ordem de flags, DSN URI/libpq proibidos em argv: exit2 sanitizado.
- V1 positivo schema1 e V2 identidade `protected` com somente subject/user_id, sem dimensão tenant: schema2/check `inventory-v2`.
- Doctor sem env selecionado: V1 preserva schema1/checks vazios; V2 válido preserva schema2. `DATABASE_URL`/`PGPASSWORD` não são fallback. Inventário inválido é recusado **antes** da resolução de conexão, como `INVENTORY_INVALID`/schema1.
- Duplicatas root/nested/alias escapado, version inválida, campos extras/mistos, referências, tipos, colunas/dimensões duplicadas, binding ausente/repetido, OR/nesting AST, roles/command e bool inválidos recusados.
- Positivos de intenção `eq text`, `memberOf uuid[]`, flags explicitamente false e emptyIntent; isso **não** aprova configuração do banco.
- Tetos/teto+1:16 dimensões/bindings/folhas,64 schemas,1024 tabelas,1024 bytes de justification,63 bytes de nome físico/GUC e2MiB de documento. Arquivo ausente/symlink recusados. Não é exaustão de todos os limites contextuais do runtime.
- Canários sintéticos de password/DSN/principal/SQL ausentes de stdout/stderr nos68 casos; argv persistido sanitizado. Campos/limitações/exits/summary/checks/scope conferidos. `conformant` em inventory significa **inventory validation only**, com `INVENTORY_ONLY`, `POLICY_RECOGNITION_PENDING` e `NO_ISOLATION_PROOF`.

Não foi fornecida conexão válida ao doctor: env explicitamente selecionado sempre ausente; DSNs sintéticos somente em argv recusado ou env não selecionado. Nenhum doctor conectado, SQL, PostgreSQL, container ou liveDSN.

## Execuções e falhas próprias

1. **Captura/admissão inicial:** novo motivo Q1; freeze/dependências/grafo capturados. O config temporário tinha `extends` com um nível `../` excedente: **TS5083 / exit1**, sem emissão/runtime. **Falha própria de instrumentação**, não finding do produto. Log original preservado.
2. **Repetição justificada — falha própria:** corrigido somente `extends` no sandbox para `../../tsconfig.base.json`, sem mudar source/pins/flags/grafo. Admissão válida exit0 acima; nenhuma repetição posterior do compilador.
3. **Execução offline única:**68 processos CLI,68 PASS, sem replay.
4. **Fechamento único:** hashes finais conferidos; snapshot owned removido e ausência verificada. Nenhum cleanup em dependências/outputs compartilhados.

Probes auxiliares: `RTK.md` ausente (sem execução de conteúdo); shell padrão apontava Node24, por isso todas as invocações de compilação/CLI usaram explicitamente Node26.13.0. Houve leitura inicial indevida do README, path do owner I: **desvio próprio de fronteira de leitura**, descartado como prova e não copiado ao snapshot; nenhum outro path T/I em autoria foi necessário. Não são findings do produto nem gates executados. Nenhum retrabalho de prompt.

Conferência final dos relatórios: JSON válido,68 registros/outputs idênticos ao receipt bruto, hashes dos13 outputs e logs/scripts retidos conferidos,17 inputs do repositório ainda idênticos e snapshot ausente. Somente validação da evidência; nenhum teste de produto recompilado/reexecutado.

## Cleanup e logs

Snapshot, dependências copiadas, ESM e fixtures removidos na mesma execução. Nenhum client/Pool/server/container criado; todos os filhos encerrados. Diretório **owned de evidência retido intencionalmente**:

`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/q1-doctor-iuvwu2`

Contém logs brutos do compilador (inicial e válido), receipts de admissão/casos e scripts QA; paths/hashes constam no JSON. Não se afirma ausência de todos os temporários: somente o sandbox executável foi eliminado. Outputs CLI brutos são sanitizados, com hashes, no `offline.json`; variantes representativas também estão embutidas na evidência do repositório.

## Limites e próximo ponto de validação

**Não aprova** PostgreSQL/RLS real, guard com zero deparse em execução, suporte/build Debian, capturas/positivos de templates, equivalência SQL, pacote instalado/build/exports, QA completo015/016/017 ou G3/G4/G5. Registries V2 vazios em D1 são intencionais e não constituem finding. D2 exige captura T→QA, novo source congelado e **QA independente final futura**; Q1 não substitui essa evidência nem autoriza avançar a story para Done.

Memória consultada: **sim** — busca dirigida em `Nortrez/rls-drizzle`; reaproveitados guard pré-deparse013 e contexto D1 reconciliado recebido, sem redescobrir história ou consumir handoffs de outras frentes.
