# 014 — Correção de scope validada; focal com fixture histórica inconsistente

**F014-4U-01 CLOSED.** `SCOPE_FIX_VALIDATED_FOCAL_REQUIRES_AUTHOR_FIX`.
Nenhum novo finding funcional/RLS comprovado. Não é aprovação do candidato
experimental nem TSC/G3/G5 PASS. O runner original revogou o receipt ao falhar o
focal; QA não alterou source, neutralizou assertions ou recriou receipt.

## Delta e review reaproveitado

Frente `local-candidate-four-scope-fix-validation`, mesmo QA independente.
Reutilizado review4d4b, sem releitura M4/core/research ou novo hash scan global
de dependências. Apenas a linha1530 de `package-content.test.ts` recebeu contextual
typing `Omit<InstalledEmissionProof, 'retained'>`; inversão recompôs271c60da.
SHA atual `e69a60f790ba04cdda5c22092da8463a51ec29382067fcfcee4cc22e0668bb31`.
Demais deltas/pins/templates finitos foram resealados; inputs completos atuais
pertencem ao prepare009 original, não a receipts ou snapshots históricos.

Desenho b62f de emissão/staging/config/grafo/native1+2/proof/leitor independente
já havia sido lido integralmente e foi reaproveitado. Sem nova API ou implementação.

## Rodada executada — 06/11/2026,05:12 UTC

| Execução, uma vez cada | Resultado/motivo |
| --- | --- |
| Node/npm `--version` | exit0/0,26.13.0/11.20.0 requeridos |
| Prepare009 original `test` | wrapper0/full1/target1/emitter2, corrigir finding anterior |
| Focal package-content sob lease/verifyReceipt/superviseRuntime originais | **57 testes:56 pass/1 fail**, exit1 |
| `clean-output.mjs test` original | exit0, cleanup dos67 outputs próprios após arquivamento |

Prepare: **quatro TS2420 exatos e zero inesperados/locais/TS2307**, em todas as três
fases; strict/EOPT/noUncheckedIndexedAccess preservados, skipLibCheck:false.
noEmitOnError:true nos checkers e false somente no emitter autorizado.
10093 inputs; full72 roots/grafo1225; target67 roots/grafo1220;67 outputs.
Contraprovas009: removed16/repaired16, ambos native1 e verificados. Nenhum novo
waiver, install root ou empréstimo de TSC PASS.

Passaram os quatro novos testes ADR0010 de classifier/negativos, reports/proof,
inventário/emissão e pins/emenda. Isso é evidência focal, não execução dos23+11
negativos instalados nem runtime instalado. Os controles contextuais do focal
têm seus resultados reais no raw, sem substituir testes PostgreSQL.

## F014-4S-T01 — manutenção da instrumentação, não finding do produto

Única falha: `T014-F05`, source899/emitido1113. A fixture de source884 chama
`g3DiagnosticData()` agora default4; a assertion preservada ainda exige
`diagnostics.length === 7`. Assertions de accounting anteriores concluíram;
as três assertions seguintes desse teste **não foram alcançadas**.

Correção preferida ao principal: **`g3DiagnosticData(true)` apenas na fixture
histórica BLOCKED de F05**. Assim volta a produzir sete diagnósticos não admitidos,
mantendo a assertion7 e todas as rejeições de false runtime/false ready, em vez
de desativar assertion ou alterar oracles de runtime. Sem novo aceite humano.

Não se classificou esse contador como comprometimento de RLS/instalação/lib.
Contudo o runner original revogou o receipt; avançar sem correção autoral violaria
as restrições explícitas de não editar source, neutralizar testes ou forjar receipt.
Não houve retry, mudança de política nem rerun para esconder a falha.

Full lint/typecheck/test/build, fresh pack, consumer/example,23+11 negativos reais,
CLI/HTTP/PostgreSQL/I-CONTEXT e audits/QA-D: **NOT_RUN**. Novo tgz/SHA inexistente,
fixtures alocadas0 e casos instalados0. Critério final do candidato ainda pendente.
Metadados privados UNLICENSED não receberam aprovação de publicação.

## Evidência e closure

[JSON](evidence/014-four-scope-fix-validation.json), SHA256
`da6bf3faaa5c8f8cf6afea8a28e5df8d24b3c4db166c42a82f1324bc6b3e6407`.
[Raw focal](evidence/014-four-scope-focal-package-content.stdout),
[prepare/contraprovas](evidence/014-four-scope-focal009-last.json),
[receipt fresco revogado](evidence/014-four-scope-focal009-receipt.json) e
[outputs arquivados sem autoridade](evidence/014-four-scope-test-outputs.tar.gz).
Reanálise usa o mesmo raw, sem repetição de produto.

Grupos capturados ausentes; runtime PGID5841 childExit1/groupEmpty:true, sem
escalation/sinal/deadline. Lease/staging/receipt/test-output ausentes;67 outputs
dev16777233/ino110306086 conferidos com receipt antes do cleanup original.
HOME/cache/TMP e closure TMP próprios removidos por dev/ino, ausência verificada.
Novos resíduos unitários0. Build preexistente ficou intocado/não revalidado.
Retenções explícitas: reports/raw/coletores/archive e `.checked-test-last.json`;
não se alega zero resíduos globais. Sem source/manifest/lock/ledger/story writes,
subagente, autofix, retry ou recursos externos. Rodada motivada por finding+delta;
nova necessidade é manutenção da fixture autoral, não falha do coletor.

**Memória consultada: sim, reaproveitada** — ADR0010/M4/6125/b62f/4d4b.
Docs da mesma tarefa reaproveitadas: mysql2 3.24.6, Node26 fs/test/child_process,
npm11.20, TS7.0.2/noEmitOnError. Nenhuma nova API externa.
