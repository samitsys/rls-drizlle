# QA014 — recuperação dos recursos exatos concluída

**RECOVERED_EXACT_OWNED_RESOURCES.** Os8 paths vinculados ao witness estão
ausentes, verificados na mesma execução. Sem steal, sweep ou remoção recursiva.

## Provas anteriores à remoção

- Witness `273fbdde…e9b17f` e coleta original `3a322ab6…2f10e4` conferidos.
  Authority/marker/owner mantinham exatamente dev/inode/hash/mode/nlink esperados.
- Token comparado somente por hash; runId, invocation, lease binding e pack authority
  coerentes. Árvores exatas; transient/retained vazios. Nenhuma capability bruta copiada.
- PID6630 ausente; grupo npm6615 ausente, corroborando o collector original que
  esperou/recolheu o processo. Snapshot numérico filtrado por ownership sem matches;
  busca dos dois paths absolutos únicos também vazia (`ps` exit0, `pgrep` exit1).
- **PID/PGID numérico do entry não foi exposto**, portanto não foi inventado.
  A ausência do entry se apoia no Supervisor009 histórico, com hash igual ao freeze
  original, mais ausência atual dos argv vinculados aos paths exatos. Rejeição
  histórica ocorreu antes do runner/filhos/fixtures. Escape deliberado do grupo
  com apagamento de argv permanece fora do contrato original, não é garantia ampliada.
- [Projeção redigida antes do cleanup](evidence/014-recovery-before-cleanup.json),
  SHA `fcf251c0e448a60ea6bd1b398dd0425467de8c71d103dae99412627d9d27d110`.

## Remoção finita e resultado

Todos dev16777233:

| Recurso | Inode anterior | Depois |
| --- | ---: | --- |
| `014-control-XJUhUJ/launch-authority.json` |110028096| ausente |
| `014-run-oEwYGN/.014-owner.json` |110028095| ausente |
| `014-run-oEwYGN/transient` |110028093| ausente |
| `014-run-oEwYGN/retained` |110028094| ausente |
| `014-run-oEwYGN` |110028091| ausente |
| `014-control-XJUhUJ` |110028092| ausente |
| `packages/tenancy/.checked-lease/owner.json` |110028058| ausente |
| `packages/tenancy/.checked-lease` |110028057| ausente |

Três `unlink` exatos e cinco `rmdir` de diretórios comprovadamente vazios;
owner foi o último arquivo e lease o último diretório. FDs fechados. Resíduos
**deste conjunto de ownership:0**; nenhuma conclusão sobre recursos alheios.
Paths absolutos, vínculos e cada operação constam no JSON.

## Escopo e evidências

- Uma execução de observação/recuperação, sem retry ou falha; motivos registrados:
  verificar ownership/processos e remover somente o conjunto já comprovado.
- Não leu wrapper/entry/unit WIP, não importou/executou runtimes, gates ou verifiers.
  Não alterou código, manifests, receipts, story/ledger ou outra worktree.
  Sem subagentes, sinais de término, npm, testes, build, publicação/push/PR.
- [JSON](evidence/014-retained-owned-recovery.json), SHA-256
  `2d23e59862f04f0fb488691ece321253bcab550938aa6370e6eccdf164d2643f`.
- Memória consultada: **sim**;9148/3a322/raw original/Supervisor009 reaproveitados.
  Docs Node26/metadata reutilizadas. Recuperação não valida o fix em autoria,
  não aprova G3/G5 nem retoma o consumidor. Critério desta frente atingido.
