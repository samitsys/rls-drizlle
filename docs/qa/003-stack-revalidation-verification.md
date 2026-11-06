# QA final 003 — investigação, não compatibilidade

Data: **04/11/2026**. Revisor independente: **Quinn / @qa, GPT-6.1 Sol**.
**Gate PASS da story 003; InReview → Done. G3/STACK-B1 continua BLOCKED.**

Base detalhada: [parecer com histórico preliminar](003-stack-revalidation-review.md).
Não houve nova instalação, execução dos scripts de evidência, compilação dos
probes, DB ou Docker neste fechamento. A revisão conferiu os registros como dados,
recalculou hashes e reanalisou os diagnósticos, sem transformar coletor em compilador.

## Aceite delimitado

| AC | Verificação independente | Resultado |
| --- | --- | --- |
| 1 | Registry oficial, UTC/tags/maior estável/manifests/peers/exports/integridades; GET próprio das 12 seleções coincide com snapshots. | Atendido |
| 2 | Node26.13.0/darwin-arm64, HOME/cache/tmp/configs próprios; ambiente fornecido versus observado qualificado após DOC-003-01. | Atendido |
| 3 | S04/S05 install/ci normais, engine-strict e scripts habilitados, exit0; locks idênticos; zero lifecycle inexistente alegado como executado. | Atendido |
| 4 | Fixtures completas, imports públicos, NodeNext/strict/skipLibCheck false, grafo completo, Nest isolado e candidata compile-only com controles. | Atendido |
| 5 | 31 snapshots/15 artefatos/20 comandos, hashes/streams/grafos e diagnósticos multiline recalculados; zero erro local nos probes principais. | Atendido |
| 6 | Investigação concluída com falha upstream explicitamente residual, sem mudar API/peers/suporte ou aprovar G3. | Atendido |

DOC-003-01 foi resolvido somente por documentação. As duas versões de ambiente
continuam distintas pela chave adicional observada `__CF_USER_TEXT_ENCODING`;
nenhuma origem ou influência foi presumida. A correção não alterou os snapshots.

## Fan-in raiz recebido e auditado

Arquivo: `docs/implementation/evidence/003-005-wave-fan-in.json`.
SHA-256: `8a5050ba9ac27359d3d0f297b7870f9cba475d9ed70e0179f0d5a40edbbbca58`.

O coordenador executou os quatro comandos sequencialmente, no Node absoluto
`/Users/satanare/.nvm/versions/node/v26.13.0/bin/node`, invocando
`/Users/satanare/.nvm/versions/node/v26.13.0/lib/node_modules/npm/bin/npm-cli.js`.
Os argv integrais e stdout/stderr estão no JSON; QA **não repetiu** esses gates.

| Comando npm | Início UTC | Fim UTC | Exit |
| --- | --- | --- | ---: |
| `run lint` | 17:46:54.015032 | 17:46:55.229136 | 0 |
| `run typecheck` | 17:46:55.229223 | 17:46:56.100900 | 0 |
| `test` | 17:46:56.101042 | 17:47:00.765664 | 0 |
| `run build` | 17:47:00.765931 | 17:47:01.510912 | 0 |

QA conferiu monotonicidade/sequência dos intervalos, exits, stderr vazio e
stdout integral. Resultado: **170 pass, zero fail/cancelled/skipped/todo**.
São regressão raiz, não 170 casos SQL/RLS ou aceite da story 004.

- Recalculados os **17 inputHashes** contra os arquivos atuais: coincidem.
- Conferidas as **13 preservações before/after**, também contra os bytes atuais.
- Ambiente do fan-in referencia `docs/implementation/evidence/002-install.json`,
  SHA-256 `944b853ea0586644d4f435c78e9eb6a25f5ec3bde96cff0934a16bb0f62a6c55`.
  Seus configs npm user/global são distintos e foram relidos: ambos vazios,
  SHA-256 `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`.
  PATH aponta primeiro ao Node26 e HOME/cache pertencem ao sandbox documentado.
- Nenhum comando foi executado por estar descrito nesse histórico; o arquivo
  `002-install.json` foi somente lido, **não reexecutado**.

## Evidência original preservada

Os cinco hashes continuam idênticos aos conferidos na revisão preliminar:

| Arquivo em `docs/implementation/evidence/` | SHA-256 |
| --- | --- |
| `003-stack-registry.json` | `6be7358bbf782592dafa26c6ce1e23fc61b0088dc2e4a662f161f42ad6824560` |
| `003-stack-fixtures.json` | `f7f661df7b18dc76ea9b6320ce6fdf3d5b0311dc413d55bb9f24b934de995ef5` |
| `003-stack-commands.jsonl` | `6b2d556b76b9eff67b8b9da0e2372c5e57b019e4e88ab0f1d6de066d9577de40` |
| `003-stack-diagnostics.json` | `45d023dc4bcad3716e4c0ea004b703e74346d2dadf703ce765fc1c449014ab6c` |
| `003-stack-preservation.json` | `77fb944ae8692593e7d974d7dc81b82c5fd1f19d25ed15ffa91ae95d6cf6502f` |

Os 20 comandos continuam preservados integralmente. S11/S12/S14/S15 mantêm
**exit1 / 70 upstream / zero locais**, inclusive os erros pg-core; S13 Nest isolado
tem exit0. S16/S17/S18 mantêm 70+6/70+1/70+9 e S19 somente erro local de import.
S20 exit0 é autoverificação, não compatibilidade aprovada.

## Limites da decisão

CodeRabbit não executado, conforme indisponibilidade já prevista, não declarado
limpo. Nenhum suporte, segurança DB/RLS, G3/G4/G5, consumidor instalado, performance
ou QA da story 004 é concedido. Resíduos/cleanup de 004 não são pré-requisitos desta
investigação independente e não foram acessados por este revisor.

Gate: [003-stack-revalidation.yml](gates/003-stack-revalidation.yml).
`reviewed_revision` nesse gate é SHA-256 dos bytes **finais** completos da story,
após Status/QA Results/Change Log e File List factual; sem hash autorreferente.

Digest final: `story-content-sha256:932dd0ab49c0e1322fce366ac7540db60e466028796ec87f446baf6522850738`.
Verificação read-only: `shasum -a 256 docs/stories/003-stack-revalidation.md`.
