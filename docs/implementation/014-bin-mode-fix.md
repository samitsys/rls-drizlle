# 014 — Modo efetivo do bin no BUILD

**AUTHOR_PENDING_QA — F014-PACK-02 HIGH.** Frente registrada
`local-candidate-bin-mode-fix`; finding não fechado, candidato não aprovado.

QA594b reutilizado:
`594b8dbcccdff6f373b9597f216f5875410703e3fd956457a9f3ef1c1df1d28c`.
571/571, lint0, build44, pack45 sem maps e cleanup0 são evidências **anteriores**.
O tgz `05753fe4…f44864` tinha bin0644 real versus authority0755. G5 não foi alcançado.

## Delta

- `compile-checked.mjs`: captura o owner do staging dentro do try/finally original,
  antes de compilar. Depois de emissão admitida e `verifyArtifacts` completo,
  finaliza **somente o bin BUILD**, antes do snapshot final, receipt e promotion.
- Escopo fechado: manifest privado0.0.0/UNLICENSED, SHA igual ao snapshot, único
  `tenancy-internal → ./dist/cli/main.js` e exports atuais exatos. Staging canônico
  `.checked-staging-*` diretamente no pacote, dev/ino/uid/gid/mode0700 preservados.
- Manifest/bin por FD O_NOFOLLOW; reads limitados e consistência fstat/named.
  Recusa traversal, symlinks, hardlinks, modos privilegiados e owner/parent alterado.
  Bin0644 recebe `fchmodSync(fd,0755)`; bin0755 não é modificado. Outros modos do
  bin são recusados. Reobserva identidade, bytes/SHA/shebang, tamanho e mtime;
  inventário completo e modos dos demais outputs permanecem iguais.
- `run-consumer.mjs`: a authority exige **0755 observado** no bin e usa esse valor,
  sem inventar execute bits. A normalização npm0644/0755 dos demais arquivos segue
  igual; a captura nunca altera permissões.
- Dois helpers exportados apenas pelos scripts privados ligam as contraprovas ao
  mecanismo real. Sem exports do pacote, contratos de receipt/authority/launch ou
  lease APIs novos. Classifier, admissão, strict, rollback e cleanup preservados.

## Contraprovas — AUTHORED_NOT_RUN

`checked-tooling.test.mjs`, **dois grupos novos**, usando a fixture original:

1. BUILD original promove bin0755 com bytes do receipt e demais outputs sem novos
   execute bits. Cópias desses outputs reais passam pelo inventário original e
   finalizer real:0755 preserva ctime/inode;0644 vira0755; modos inseguros, links,
   stage substituído, inventário/shebang/manifest/exports inválidos são recusados.
   Sentinels externos à cópia não mudam. Um segundo BUILD com metadata inválida
   exercita o rollback original, exigindo ausência de output/receipt/staging/lease.
2. Captura real usada pela authority observa0755 e recusa0644/0700/0777, modos
   privilegiados, links, hash divergente e traversal, sem chmod. Arquivos comuns
   conservam a projeção npm anterior. Não é um modelo/regex duplicado.

Fixtures só serão criadas quando QA executar: roots/cópias próprios, remoção na
mesma execução e checagem de ausência. Nenhum recurso/TMP/lease do QA foi tocado.
As três linhas aceitas da fixture maps permanecem byte-idênticas. Não extrapolar
os571 anteriores para uma nova contagem PASS.

## Freeze e reversibilidade

| Arquivo | Before SHA-256 | After SHA-256 |
| --- | --- | --- |
| `packages/tenancy/scripts/compile-checked.mjs` | `bdd3556f3ac332976caab5236f6045be5d916dffcecdfe8d80939f0affd8b588` | `c7de69b4ecd4ceecf602304c3292191e293a083c44663bffb48787b52b8b19b1` |
| `packages/tenancy/scripts/run-consumer.mjs` | `dc36f4c877cb5dd6e80c4a4c8595e1333d5b0dcb61ddbe39b7e7480ec191dac4` | `f4967203bf42f3945a82485f04ab74a235df366ff42ac0bcf5a5f1be2f20be13` |
| `packages/tenancy/scripts/checked-tooling.test.mjs` | `3b41f22ab1899d79a124671e4388847bc09dfa0f81e5a9af7b5735e1940d21c3` | `7fa32f42f6129afa04a509ae413be04b25bca11828a1be063a9de02a3c742b1c` |

[JSON com edits reversíveis](014-bin-mode-fix.json):
`74a6adc295329b30f4ac190c570748d8d7480fbb6ffb639234e9156e35525c50`.
Reconstruções textual direta/inversa recuperam os três hashes exatamente; sem
copiar fontes antigas integrais. Isso **não** é validação sintática ou de runtime.

Entry43db, support0d9, unit2d5, manifest879d e configbuild6f479 permanecem intactos,
com hashes completos no JSON. ENV1386/10grupos/contratos/SQL/Nest não foram reabertos;
inspector continua proibindo maps e exigindo igualdade de modo + execute bit.

## Execuções e limites

- **finding:** leitura/hash dos baselines/QA594b e memória; sem repetir gates.
- **finding:** patch dos três scripts e autoria das contraprovas; nenhuma execução.
- **finding:** conferência textual de ordem/guards, hashes, serialização/readback.
- **falha própria:** referência herdada `RTK.md` indisponível; falha só de leitura,
  sem finding de produto, retry ou efeito no código.

Docs grounded-docs reutilizados: [Node26 fs.fchmodSync](https://nodejs.org/docs/latest-v26.x/api/fs.html#fsfchmodsyncfd-mode)
altera permissões pelo FD e retorna undefined; a prova vem de fstat/named, não do
retorno. Node26 fs/test/child_process e npm11 da tarefa também reutilizados.
Pins informados pelo QA: Node26.13.0/npm11.20.0/TS7.0.2/Drizzle1.0.0-rc.5;
documentação major não certifica suporte ao patch.

**Zero imports/runtime Node de produto, compiler/lint/typecheck/test/build/pack/DB
autorais.** Tudo novo NOT_RUN. Cleanup autoral: **0 recursos de produto criados,
0 resíduos próprios**; sem declaração de cleanup global. Sem subagentes, polling,
autoaprovação, ledger/story/AGENTS/consumidor externo writes, publish/push/PR/commit.

Memória consultada: **sim**,594b/5e8f/1a52/1386/3a322/9148 e query bin/mode reutilizados.
**Exatas7/native1 não é TSC/G3 PASS; G5 strict0 obrigatório, ainda NOT_RUN.** Parada
no delta + dois reports: AUTHOR_PENDING_QA. Execução e aprovação cabem ao QA independente.
