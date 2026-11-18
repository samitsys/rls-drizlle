# QA014 — metadata resolvida; entry rejeita configs npm próprias

**FAIL_ENTRY_ENV_CONTRACT_OWNERSHIP_RETAINED.** Primeiro bloqueio real:
`F014-ENTRY-01 HIGH`. O consumidor original chegou ao entry e terminou com
`R014_ENTRY_REJECTED` / `INSTALLED_OWNERSHIP_UNCERTAIN`, antes de pack/G5.
**Não há candidato aprovado. Recursos e lease foram preservados como UNCERTAIN.**

## Metadata e reaproveitamento

- [Witness do coordenador](evidence/014-manifest-inode-isolation.json) conferido
  contra o arquivo local: dev16777233, inode110015068, **nlink1**,2324 bytes, SHA
  `879db6d27d77f8a2c2e4698ed1c9e80058792f0ad1418f6db7d55bfb4717b35a`.
  uid/gid/mode/flags/mtime/ACL/xattrs correspondem ao witness. Guard nlink intacto.
- Prova do FD original/nlink3 pertence ao witness do coordenador; QA não abriu
  aliases antigos nem leu/modificou a outra worktree. Nenhuma metadata foi alterada por QA.
- Ambos os `verifyReceipt` originais009 passaram **sob lease original**:
  test52/build88 outputs,9885 inputs cada, receipts byte-idênticos aos de9148.
  Troca de inode não tornou o snapshot por bytes stale. Nenhum receipt reescrito.
- Reutilizados de9148:39/39 focal,569/569 full, lint0, build0/88 outputs e
  exact7/native1. **Não TSC PASS nem G3 integral PASS; G4/G5 sem waiver.**
  Zero prepare/lint/typecheck/test/build/root audit repetidos. Código79, templates11
  e dependências físicas9810 permaneceram iguais antes/depois da execução.
  Sem reabrir10 grupos, contratos, oldTest2, core, SQL ou Nest históricos.

## Execuções desta frente

Exits reais; tempos externos em segundos. Cada comando teve motivo novo delimitado.

| Execução | Exit | Tempo | Motivo |
| --- | ---: | ---: | --- |
| Node absoluto `--version` | 0 | 1,163 | Identidade26.13.0 |
| npm absoluto `--version` | 0 | 0,897 | Identidade11.20.0 |
| `ls -lde` do manifesto | 0 | 0,015 | ACL preservada |
| `xattr` nomes | 0 | 0,008 | Atributos preservados |
| `xattr -px` valor | 0 | 0,005 | Bytes do atributo preservados |
| Dois `verifyReceipt` sob `leaseAsync` originais | 0 | 1,854 | Admissão dos artefatos existentes |
| `npm run test:consumer --workspace=packages/tenancy` | **1** | 4,012 | Primeira tentativa pós-metadata; parar |

Uma **falha própria** anterior ao primeiro comando: este Python não expõe
`os.listxattr`; preflight abortou sem TMP/recursos. Corrigida somente a leitura para
`xattr` nativo. Nenhum gate, consumidor ou variante foi repetido; sem autofix.

## F014-ENTRY-01 — conflito no ENV do entry

`tests/installed-consumer.integration.ts:615` rejeita incondicionalmente os nomes
`NPM_CONFIG_USERCONFIG`/`NPM_CONFIG_GLOBALCONFIG`, com regex case-insensitive,
antes de parsear argv/ownership ou chamar `runInstalledCandidate`.
Porém `scripts/run-consumer.mjs:54–65` aceita esses configs vazios dentro do TMP
próprio e os mantém. `run-tests.mjs:67`, supervisor original, herda esse ambiente.
As duas chaves constam no ENV fechado desta execução: conflito determinístico.
O raw não fornece stack do primeiro throw; não se inventa diagnóstico instalado.

Correção delimitada: reconciliar a fronteira **wrapper→entry** para configs
próprias vazias, sem admitir secrets/configs arbitrários, enfraquecer authority,
trocar supervisor ou contornar o fluxo npm. Cobrir essa fronteira real.
Não repetir gates de código imutável. Não roubar/remover a lease retida.

**NOT_RUN:** pack/tgz/digests, instalação, G5, exemplo, PostgreSQL, E2E/CLI/oracles014
e audit consumidor. Nenhuma decisão de pin ou ampliação de waiver é inferida.

## Cleanup: collector removido; recursos originais retidos

Os7 grupos identificados do collector estão ausentes; seu TMP/HOME/cache/configs
foram removidos na mesma execução com dev/inode conferidos. Não há PID/grupo runtime
exposto por relatório final para inventar prova adicional. **Não declarar cleanup global0.**

Retidos, todos dev16777233, sem alteração por QA:

| Recurso | Path | Inode |
| --- | --- | ---: |
| Lease | `packages/tenancy/.checked-lease` |110028057|
| Control | `…/T/opencode/014-control-XJUhUJ` |110028092|
| Run | `…/T/opencode/014-run-oEwYGN` |110028091|

[Witness de ownership](evidence/014-post-metadata-retained-ownership.json) contém
paths absolutos, dev/inodes, hashes de authority/marker/owner, token hash e runId;
transient/retained vazios. Limpeza futura exige ownership-bound remediation desses
IDs, não sweep. Nenhuma capability bruta/secret foi copiada. Bancos criados por QA:0.

## Proveniência

- [JSON](evidence/014-post-metadata-validation.json), SHA-256
  `3a322ab662fa3e4895d32f131a06c935bbef937b38e79fdee268a56b5a2f10e4`.
  Raw único/hashado em `014-post-metadata-*`; collector/análise612d reutilizados.
- Memória consultada: **sim**;9148/7e7f/612d/83aef/3304/67eee/2470 reutilizados.
  Docs MCP Node26/npm11/PG18/Drizzle1.0 e docs metadata do coordenador reutilizadas.
- Node26.13.0/npm11.20.0, TS7.0.2, Drizzle1.0.0-rc.5, pg8.23.1 e flags intactos.
  Sem subagentes, novo waiver, publicação/push/PR ou escrita em código/manifests/lock/
  flags/AGENTS/story/ledger/plano/consumidor externo. Critério de parada atingido; sem retry.
