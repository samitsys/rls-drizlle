# 014 — QA independente da admissão dos quatro undefined

**FAIL_SCOPED_LOCAL_CANDIDATE_VALIDATION. F014-4U-01 aberto.**
O primeiro prepare009 fresco encontrou um TS2322 local que impede emitir/executar
as contraprovas novas. Não é finding de escape RLS nem falha comprovada de
instalação/mysql2. Nenhum candidato experimental foi aprovado.

## Escopo e autoridade

Frente `local-candidate-four-undefined-integrated-qa`, sem subdelegação/autoria.
ADR0010 lido integralmente; baseline main integrada015–017 preservada.
Os11 hashes after/before autorais foram conferidos/reconstruídos em memória;
amendment b30e644d, root lock ced76d, manifest e9edbf e contracts6a0a conferiram.
Sem edição de src/testes/manifests/locks/configs, receipts manuais, ledger/story,
outra worktree, recursos remotos, push/PR/publicação. Instalação6125 reaproveitada.

## F014-4U-01 — projection alarga scope e quebra a preparação

- Local: `packages/tenancy/tests/package-content.test.ts:1539:9`.
- Native: **TS2322**, `Type 'string' is not assignable to type 'InstallScope'.`
- Causa: objeto `projection` sem contextual typing, criado na linha1530, alarga
  `scope` para `string`; seu spread não satisfaz `InstalledEmissionProof`.
- Impacto: full checker009 bloqueia antes de checker target, negativos/emitter e
  runtime focal. Portanto não há evidência executada de confiabilidade das novas
  contraprovas/admissão nem caminho autorizado até fresh pack/consumer/example.
  É erro nativo de código executável de teste, não contador/parser/doclabel.
- Correção sugerida ao autor/principal: contextual typing de `projection` como
  `Omit<InstalledEmissionProof, 'retained'>`, ou tipo igualmente preciso; conservar
  todos os testes, flags rigorosos e o waiver de quatro. QA não aplicou a correção.
- Após delta/freeze novos: uma nova preparação/focal e, se admitidos, os gates e
  consumer/example ainda não executados. Não reinstalar root nem pedir novo waiver.

## Execuções — 06/11/2026,05:06 UTC

| Execução, uma vez cada | Motivo e resultado |
| --- | --- |
| Node absoluto `--version` | Runtime requerido: exit0,26.13.0 |
| npm absoluto `--version` | Toolchain requerida: exit0,11.20.0 |
| `node packages/tenancy/scripts/compile-checked.mjs test` | Novo delta ADR0010: wrapper1/full native1, **BLOCKED** |

Mesmo raw reanalisado independentemente, sem import de produto ou rerun:
**5 diagnósticos =4 TS2420 autorizados exatos +1 TS2322 local**; missing/duplicatas0,
TS2307=0. Paths/posições/mensagens completos dos quatro conferem com o oracle
histórico independente. Classificador não aceitou o quinto; fail-closed correto.
**Não é TSC/G3/G5 PASS.** Emitter/native2 não foi alcançado.

Full checker: **72 roots,1225 entradas de grafo únicas**, todas rastreadas nos
**10093 inputs**. strict/EOPT/noUncheckedIndexedAccess/noEmitOnError/noEmit:true,
skipLibCheck:false, sem noCheck. Freeze externo100 fontes/9998 entradas físicas
de dependências intacto depois do prepare; sem alegação de contagens históricas.

Focal runtime, lint/typecheck/test/build npm,23+11 negativos instalados, fresh pack,
consumer/example, CLI/HTTP/PostgreSQL/I-CONTEXT, fixtures e audits/QA-D:
**NOT_RUN**. Casos runtime0; fixtures alocadas0; tgz/SHA novo inexistente.
Os quatro undefined não motivaram a parada; o erro local que impede a validação sim.
972/972/build58/M4, tgz124a6 e audit651f não foram emprestados como aprovação atual.
Metadados privados UNLICENSED continuam sem autorização de publicação, não um
finding funcional adicional.

## Evidência e cleanup

[JSON da rodada](evidence/014-four-undefined-integrated-qa.json), SHA256
`4d4b13009f7ccaefa4f5cd3390b73a21d88077c2a87406cd03a3b0a4e83dd000`.
Raw imutável: [prepare stdout](evidence/014-four-undefined-focal-prepare.stdout),
[stderr](evidence/014-four-undefined-focal-prepare.stderr),
[attempt009](evidence/014-four-undefined-focal009-last.json).
Hashes/inodes/execuções, coletores reutilizados e reanálise estão no JSON.

Cleanup na mesma execução: PGIDs93125/93126/93128 ausentes, nenhum sinal corretivo;
staging owned `.checked-staging-Xefeu9` removido, lease ausente, test receipt/output
ausentes. HOME/cache/TMP próprios dev16777233/ino110305151 removidos e verificados;
novos resíduos unitários0. Prepare original revogou o receipt/output test anterior,
sem cópia/restauração manual. Attempt falho permanece como evidência, não autoridade.
Estado build preexistente ficou intocado/não revalidado. Reports/raw/coletores
allowlisted são retenções explícitas; não se alega zero resíduos globais.

Critério de parada: finding nativo acionável entregue ao principal, sem autofix,
rerun ou ampliação de waiver. Repetições de produto0; falhas próprias0;
retrabalho de prompt0. Leitura/reanálise do mesmo raw não executou gates novamente.

Documentação reaproveitada da tarefa: mysql2 3.24.6 oficial; Node26
fs/test/child_process; npm11.20; TS7.0.2/noEmitOnError. Nenhuma API externa nova.
**Memória consultada: sim** — briefing/list/query e contexto ADR0010/M4/6125/b62f/
1a138/d569; handoffs históricos não consumidos nem usados como autoridade.
