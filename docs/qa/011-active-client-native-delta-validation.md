# 011 — QA do delta do parent e contraprova nativa delimitada

**FINAL — DELTA ACEITO; CONTRAPROVA NATIVA DELIMITADA; CLEANUP CONFIRMADO.**
Review independente limitado ao delta dos findings NATIVE-PARENT-01/HIGH e
NATIVE-PARENT-02/MEDIUM; ambos resolvidos no source revisado. Primeira e única
sequência OLD healthy → NEW healthy → OLD fault → NEW fault concluída.
Contraprova causal do HIGH de produção aceita **somente no cenário de erro nativo
do client ativo e no manifest abaixo**. Não é aprovação geral da story.

## Proveniência e escopo

- Front `sql-native-parent-delta-validation` e repeatDecision
  `native-parent-after-two-findings` registrados antes pelo coordenador.
  Este revisor não escreveu em `.aiox/integrated-execution.json`.
- Delta FINAL: `docs/implementation/evidence/011-active-client-native-parent-fixes.json`,
  SHA-256 `d7b189edb649d0f8ebb6e8a311b55d0945270fd6c4d11b1eff52734ccd8a2304`.
- Parent original IO/MJS: 715 linhas, 53903 bytes, SHA-256
  `4b7ab7d35e4cd4ae239e8031e11a463202669d077ba7ae4794387308a25c7c95`;
  baseline551 `382e107667178412ef062f362b81e73c27239f08107369634d44d53f3e7a14e9`;
  diff `ff45408dab199b2143f64ef8a185c6b34d33431a2533fe9383999767758a6630`.
- QA anterior `7fe5bb632f01713c2021344a3775cc4c031b9b999b045fd31e0552a12e3f50d4`
  permanece FINAL imutável, com zero snapshots/TSC/DB naquela execução.
- Nove records congelados e nove blocos previamente aceitos foram conferidos por
  igualdade de bytes. Review551, child188 e transporte não foram reabertos.
  Guards, traces e identity oracles declarativos do autor não viraram runtime proof.
- Produção NEW: manifest
  `b1d00b5d72b6dc5d3bd0d310c36dfbba6c88c48979ec068c4aa2794cb875d6ab`.
  Child idêntico OLD/NEW:
  `955eead9aed0df195a647f49f5297f319af6cd06e4fbf63574969392d8bc0949`.
  Bindings completos por arquivo estão no JSON.

## Review exclusivo dos dois findings

| Finding | Disposição e base no parent715 |
| --- | --- |
| NATIVE-PARENT-01/HIGH | **Resolvido no delta.** Estado por caso registrado antes de listen/spawn; reap e proxy separados de backend/oracle independentes (338–398, 432–438, 566–576). Rescue externo permite somente a última oportunidade de cada witness antes de `Pool.end()` (644–672). Gate real de destruição exige confirmações, pool fechado e mapas vazios; UNCERTAIN retém fixture/home/ownership (680–688). PID desconhecido/multiconexão não são N/A; falha original não desaparece após recuperação. |
| NATIVE-PARENT-02/MEDIUM | **Resolvido no delta.** `primary.present` preserva falsy; cleanup distinto por `Object.is`, ordem e ocorrências (321–337, 562–565). Aggregate `[primary,...cleanup]` somente após finally (577–585). Classificação privada por WeakMap/whitelist, sem getters ou payload bruto (61–92, 639–641). |

Nenhum novo finding acionável no delta. Nos quatro casos, os witnesses normais
foram CONFIRMED em `case-finally`, uma tentativa cada; rescue/N/A/UNCERTAIN e throws
arbitrários foram analisados estaticamente, **não receberam novas injeções runtime**.
Não houve erro primário ou de cleanup do parent nesta rodada.

## Admissão histórica física, sem unidades

Snapshots próprios OLD/NEW/shared a partir dos archives históricos, não do código
root em WIP: 42/42/3 arquivos TS e 5715 arquivos físicos de dependências por árvore,
todos conferidos pelo manifesto histórico; sem symlinks ou nova instalação.
OLD conserva TestV4/14 units; NEW conserva o histórico6f5/25 units. **Nenhuma dessas
units nem as 26 atuais foi executada** ou importada como substituta histórica.

| Árvore | full / target / emitter / wrapper | Diagnósticos | Evidência |
| --- | --- | --- | --- |
| OLD | 1 / 1 / 2 / 0 | sete exatos em cada fase, zero novos | graph661, outputs39; negativos009 removed/repaired16 cada |
| NEW | 1 / 1 / 2 / 0 | sete exatos em cada fase, zero novos | graph661, outputs39; negativos009 removed/repaired16 cada |
| shared pg-only | nativo0 | zero | três helpers; `noEmitOnError:true` |

Node26.13.0, TypeScript7.0.2, Drizzle1.0.0-rc.5, pg8.23.1 e
`@types/pg`8.23.1. `strict:true`, EOPT:true e `skipLibCheck:false` preservados.
O emissor condicionado009 mantém sua exceção original `noEmitOnError:false`;
full/target permanecem true. Não é relaxamento da config base, `noCheck`, strip,
transpile ou TSC PASS. Os exits nativos não zero estão integralmente preservados.

Binding MJS original chama `verifyReceipt`/inventários/verifiers009 reais,
com hashes atuais de inputs/outputs/recibos, antes/depois de cada caso; shared usa
installation/snapshot/classify/assertGraph/verifyArtifacts/inventory reais.
Doze verificações runtime confirmaram os mesmos digests antes/depois, incluindo
shared antes de import/depois de cleanup. Não houve novo checker para relatório.

## Sequência causal única observada

PG18.6, Docker29.6.1, imagem local
`sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5`.
Role direta `fixture_app`, sem superuser/BYPASSRLS/memberships/ownership.
Endpoint derivado da fixture própria via proxy único por caso; nenhum alvo externo.

Todos os casos: PAUSED, BEGIN confirmado, probe SELECT1/ReadyT, pending0,
wirePID=IPC, uma conexão, nenhum protocolFailure. Startup/auth/ROW/parâmetros
continuam opacos. Resultados:

| Caso | PID / backend / listener | Observação |
| --- | --- | --- |
| OLD healthy | 34435 / 132 / 0 | exit0; sem CUT; callback/unidade resolvidos; COMMIT1/ReadyI; END e cleanup válidos |
| NEW healthy | 34550 / 149 / 1 | exit0; sem CUT; callback/unidade resolvidos; COMMIT1/ReadyI; END e cleanup válidos |
| OLD fault | 34656 / 165 / 0 | CUT no socket próprio entre queries; exit1/signal:null; somente PAUSED; sem END/RESUME/WORK_SETTLED ou parentkill; três assinaturas fatais confirmadas |
| NEW fault | 34782 / 181 / 1 | CLIENT_END17404.099ms com callback pendente/unidade ativa; RESUME17404.107; WORK_SETTLED17404.182; exit0 e rejeição `reasonKind:error` |

NEW fault: callback terminou nominalmente; unidade rejeitou; discard1/release1,
release somente após callback; end1/remove1; zero COMMIT confirmado no wire;
zero leases/clients residuais. END sozinho não fundamentou a conclusão.
OLD fatal: 1353 bytes de stderr, SHA-256
`5080ced744ffa065dcab09e56cce479fa4f942eefa2503270adfd2a2f7932d96`;
unhandledErrorEvent/clientEmitterSignature/nativeConnectionSignature true,
knownSecretPresent false. **Somente bytes/hash/flags foram persistidos**; stderr
fatal bruto, mensagens, stack, cause, credenciais e DSN não foram arquivados.

Os quatro backends estavam ausentes em uma query cada e os quatro oracles18/policies
foram confirmados **antes de Pool.end e antes da destruição da fixture**.
Nenhum witness retry. As quatro query-admin exit2 na readiness inicial do harness
owned não são repetição de caso, calibração ou retry de witness.

## Execuções e cleanup

| Execução | Motivo | Quantidade / exit |
| --- | --- | --- |
| Review delta | `finding`: dois findings reais no source alterado | 1 / estático |
| `python3 provision.py` | primeira materialização histórica autorizada | 1 / 0 |
| `python3 launch.py admit` | primeira admissão destas árvores via009 | 1 / 0; 04:07:56–04:08:14Z |
| `python3 launch.py run` | primeira sequência4, condicionada a review/admissão | 1 / 0; 04:10:14–04:10:35Z; 21144ms |
| `python3 absence.py` | auditoria independente readonly dos recursos owned | 1 / 0 |
| `python3 seal.py` | arquivar bytes existentes, sem reexecutar produto/checker | 1 / 0 |
| `python3 cleanup-sealed.py` | verificar archive e remover somente staging próprio | 1 / 0 |

Argv/env sanitizado/UTC/exits/stdout nativo completo de admissão e resultados
sanitizados estão no archive. stderr dos dois launches vazio. Sem subagentes,
MCP midtask, supervisor adicional, monitor, polling, calibração ou retry da sequência.
Sem falha própria de instrumentação ou retrabalho de prompt.

Parent confirmou children, proxies, Pool, witnesses, subprocessos Docker, diretórios
runtime, container e rede encerrados. Auditoria independente fez sete comandos
readonly: IDs exatos container/rede ausentes, nenhum listener nas portas
60971/60977/60986/60995/61000; 72 PIDs Docker ausentes; quatro grupos esperados ausentes.
PGIDs dos parents29398/34066 foram observados vivos por OS. PGIDs dos children são
reportados/inferidos de `detached:true`, com ausência dos grupos esperados observada;
PGIDs Docker não foram amostrados vivos (herança esperada34066, não observação).

Staging próprio: `011-native-delta-qa-etm60gnp` sob TMP aprovado do OpenCode.
Os 252 arquivos foram arquivados e verificados em disco antes da remoção exclusiva
desse diretório; identidade device/inode conferida, sem symlinks. Remoção concluída
e ausência confirmada por `os.path.lexists == false`; nenhum staging retido ou
recurso owned residual. Nenhum container/rede/PID foi destruído pela selagem.

## Evidência reconstruível e limites

Únicos outputs novos: este documento e
[`evidence/011-active-client-native-delta-validation.json`](evidence/011-active-client-native-delta-validation.json).
O JSON contém instrumentos UTF-8 originais e archive
`base64(zlib(UTF-8 JSON))`: mapa de caminhos relativos com `utf8`, `utf8Bytes` e
`sha256`. Decodificar e conferir hash comprimido/descomprimido e cada entrada,
**sem executar os instrumentos arquivados**. Inclui sources/configs/pins históricos,
grafos, negativos, outputs e recibos reais. Dependências físicas não são embutidas:
o manifesto5715 integral identifica os bytes conferidos nas três árvores.
Recibos idênticos before/after são armazenados uma vez, ligados pelos digests
das doze verificações, não fabricados como novas execuções.

Resultado nativo sanitizado: SHA-256
`71d3806f3d409b8c02ce433904a17dd90ae6122c09cd0822c7cc5089d053cd58`.
SHA-256 final do JSON QA:
`4f82bfb5f3969d30fad6e397ab5453fb77907b698e8ce682326b8d46c6549a5d`.

**Não aprova G4/RLS, AC3 hidden rollback, G5, Done, compatibilidade integral,
matriz SQL restante ou QA HTTP anterior.** `reasonKind:error` não prova code/cause;
zero COMMIT no wire não prova rollback oculto. G3 exact7/native1 continua waiver,
nunca TSC PASS. Não houve mudança em fontes, candidatos, reports anteriores,
story/plano, root manifests/outputs ou registro do coordenador.

Memória consultada: **sim** — checkpoint, FINALs e review anterior reutilizados;
sem MCP midtask e sem repetir spike, unidades ou partes imutáveis.
