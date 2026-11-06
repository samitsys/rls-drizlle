# 014 — Autoria da admissão dos quatro undefined

**Estado: AUTHOR_PENDING_QA.** Frente `local-candidate-four-undefined-admission-author`.
Lote integrado sobre M4, conforme [ADR0010](../decisions/0010-mysql2-and-undefined-type-admission.md).
Não é aprovação, TSC/G3/G5 PASS nem candidato instalado validado.

## Entrega

- G3/G5: CLEAN/native0 ou quatro TS2420 exatos, multiplicidade1; sete/TS2307,
  subset, duplicatas e regressões não recebem admissão automática.
- mysql2 exato3.24.6 somente nas devDependencies das duas fixtures Nest/exemplo;
  instalação6125 do principal reutilizada, sem reinstalar ou mudar runtime PostgreSQL.
- Emissão condicionada preserva native2, staging owned vazio, configs rigorosas,
  grafo/inputs/deps imutáveis, negativos restaurados, inventário completo+TSFILE,
  identidades e proof retido. Leitor independente confere preimages e texto nativo.
- `EXPERIMENTAL_READY_FOR_QA` é distinto de PASS e só pode resultar de todas as
  lanes/casos/oracles/cleanup concluídos. BLOCKED permanece não sucesso; strict
  `LOCAL_CANDIDATE_READY_FOR_QA` exige CLEAN em todos os gates.
- M4/015–017,23 negativos legados+11 contextuais, I-CONTEXT, CLI contextual,
  recursos e launcher Darwin preservados. Sem alteração de src/configs base,
  origem/worktree, story/ledger ou `run-example.mjs`.

## Evidência autoral

Compiler, lint, typecheck, testes/contraprovas, build, pack, install, runtime e DB:
**NOT_RUN pelo autor**. Zero imports/execução Node de produto e zero subagentes.
Somente leitura, autoria, hashes, reconstrução textual em memória e serialização.
Os11 baselines anteriores foram recuperados com SHA exato, sem revert do checkout.
As posições das diretivas foram conferidas no source6a0a: colunas3/5/7, não3 fixa.
972/972 e build58 são históricos M4; nenhum novo resultado foi observado.

Manifest de fontes com hashes before/after, deltas reversíveis, contraprovas
NOT_RUN e registro A0/A1/S1–S3: [JSON](014-four-undefined-admission.json).
SHA256 do JSON: `b62f187466c427496d9219fa9964ef54682563dac5c342d366527bffc63d4382`.

Nova emenda: `docs/implementation/evidence/014-mysql2-consumer-template-amendments.json`,
SHA256 `b30e644d0dafd9f4f197e872434e76fafaf98dbbccf2d6b1e6320ea5b1df7400`.
Pais fe84/2f1c preservados. Root lock ced76d e manifest e9edbf mantidos.

Execuções: A0 interrompida sem código; A1 autoria integrada; S1 correção de coluna
fixa e S2 omissão de CONFIG na inversão, ambas **falhas próprias de instrumentação**;
S3 readback/hash/serialização. Nenhum finding funcional novo comprovado.
Cleanup autoral: temporários/grupos/DB criados0, resíduos próprios0; não abrange
recursos históricos de outras execuções.

Documentação reaproveitada da tarefa: grounded-docs mysql2 3.24.6 oficial,
Node26.13.0 fs/test/child_process, npm11.20.0 e TS7.0.2/TSConfig noEmitOnError.
Sem nova API externa ou mudança do pin Drizzle1.0.0-rc.5.

Próximo responsável: QA independente, uma rodada integrada e fresh pack da árvore
corrente, mesmo digest em consumer/example; nunca tgz124a6 antigo. Principal mantém
story/ledger. Sem commit, push, PR, publicação ou autoaprovação nesta entrega.

Memória consultada: sim — ADR0010/M4/6125 e continuidade1a138/d569/8ece/7c14.
