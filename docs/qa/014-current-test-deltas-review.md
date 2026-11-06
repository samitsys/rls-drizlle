# QA014 — Deltas Test2 atuais, revisão somente estática

**STATIC_DELTAS_ACCEPTED_PENDING_FANIN_GATES — 05/11/2026.** Nenhum finding novo
neste recorte. Correções do entry e três contraprovas são adequadas por inspeção;
**não há compiler/lint/test PASS nem fechamento executivo dos findings**.
Frente registrada: `local-candidate-current-test-deltas-review`. Mesmo QA8438,
independente dos autores; Dev3 em edição não foi lido.

## Inputs e proveniência

| Input | SHA-256 |
| --- | --- |
| `packages/tenancy/tests/installed-consumer.integration.ts` | `bb72055288d720c95b4413352c5916b0a3ee2acf3b33421b72a7b383b4e8d8fc` |
| `packages/tenancy/tests/package-content.test.ts` | `e45cf7a49339a0139b7438d58e5bb1c264e77da8570220558e2a0073ae6a72d3` |
| `docs/implementation/evidence/014-test-gate-fixes.json` | `9c80811d3be7e5f2c4da90ac293ceb5cddd42871598ff5308b6edadd274ac8bf` |
| `docs/implementation/evidence/014-archive-counterproofs.json` | `9636ef29b6915265a5d210a005dc4b815bbf58a5cf42daa0656a811557a172ba` |

MDs correspondentes e ambos os JSONs lidos. Hashes e ancestrais sem symlink
conferidos. Inversão em RAM dos dois edits do entry recupera exatamente
`dd0d9d50…fc6274d`; diff integral confere `7f1cb072…db6f3`. Corte do append unit
recupera **76.529 bytes/795 linhas/SHA b39619c7…668f16**: os34 grupos anteriores
permanecem byte-intactos. Append5.755 bytes/75 linhas; diff confere
`fc5f6500…adc71`. Agora **37 grupos únicos autorados, NOT_RUN**.

QA8438 (`8438d9fea7cc0236e5385e5860d764b16586ee74250eaecad6ffb1b5f5070aed`)
e QAf81 (`f81e3a37c0e904a70080fd5f40eb7db059f6a235b3840c70e35606a4ae2a5278`)
reutilizados fora desses deltas, com igualdade aos baselines reconstruídos.
Contratos2470/QA613/e388 permanecem aceitos, sem redesenho. Do QA407190
(`407190ce74c40b0e49719437ebd99e177ea902d0b0036d557c5e700a3eb41d63`), somente
os findings RUN05/07 foram lidos; nenhum suporte/wrapper Dev3, antigo ou WIP.

## Entry — disposição estática

- **F014-GATE-01 / F014-T2-03: correção aceita ESTATICAMENTE; compiler/runtime
  pendentes.** Linhas405–408 separam `K-BIN`/BinFacts dos oito outros IDs/CliFacts
  antes de `observed`, evitando a extração da union heterogênea anterior. Os nove
  IDs aparecem uma vez no switch e chegam ao mesmo `correlate('CLI', caseId,
  process)`. Counts, PIDs únicos, WORKER, ROOT_SMOKE, lifecycle e K-CANCEL permanecem
  intactos por diff. Sem cast, supressão ou alteração da API frozen. Não se afirma
  que TS2345 desapareceu na execução; não fechar os findings antes dos gates.
- **F014-GATE-03, somente Test2: correção aceita ESTATICAMENTE; lint pendente.**
  Linhas43–46 exigem string/até8.192 bytes UTF8 antes do loop. Cada unidade UTF16
  deve ser maior que0x1f: rejeita exatamente C0 em qualquer posição, como o regex
  anterior. Empty string, espaço, DEL/C1, pares de surrogates e surrogates isolados
  conservam o resultado anterior quanto a C0 e ao byte bound. Um code point C0 não
  pode ficar oculto em surrogate pair. Sem regex de controles ou rule disable.
  **Parcela Dev3 e finding misto não encerrados.** Não foi executada bateria de chars.

As disposições estáticas anteriores de T2-01/02/04/05 são reutilizadas; projeção
exact7, negativos FINAL08b68, receipt binding e vetores INIT/TAR não foram alterados.

## Append — contraprovas RUN05/07

| Grupo / linhas unit | Parecer focal |
| --- | --- |
| **T014-A01**,799–837 | Positivos aceitam root independente e opcionais declarados legítimos em Nest/CLI JS e d.ts, impedindo um ban global. Negativo direto altera só root JS; transitivo altera só leaf JS alcançada por import relativo → reexport. Hop/leaf reais constam do inventário/buildFiles. |
| **T014-A02**,838–850 | Mesma distinção em declarations: root d.ts → hop → leaf, com specifiers `.js` e arquivos JS/d.ts correspondentes presentes. Negativos direto/transitivo acrescentam opcional apenas à declaration; a leaf runtime permanece independente. Não basta conferir root JS ou só imports diretos. |
| **T014-A03**,852–868 | Positivo nominal usa os mesmos TAR/autoridade do negativo. Somente o path da entrada q (`dist/nest/index.js`) vira p (`dist/drizzle/index.js`), já listado. Precondição confirma size/mode iguais. List length, entryCount, tamanhos/modos por posição, unpackedSize, bytes/size/SHA1/SRI do archive permanecem iguais; p duplica e q some. Não há erro concorrente de integridade. |

Nos A01/A02, cada cenário fornece sua **própria autoridade coerente com seus bytes**;
builders anteriores refazem buildFiles, hashes/tamanhos/modos, TAR e npm metadata/SRI.
Não é autoridadeA contra bytesB. Os dois novos helpers apenas constroem dados;
`inspect` continua chamando **inspectCandidateArchive real**, e A03 o chama
diretamente. Checks locais de A03 comprovam o arranjo, não decidem admissão.
Nenhum parser, traversal model ou inspector falso foi introduzido.

**Contraprovas aceitas no recorte estático, não resultados observados:** positivos
devem admitir e mutantes devem recusar. RUN05/07 do produtor continuam abertos
até sua revisão/remediação e execução próprias; este parecer não aprova Dev3.

## Limites, execuções e parada

- Leituras/hash/Python stdlib somente: inputs pinados, reconstrução/diffs em RAM,
  contagem de declarações e readback final. Motivo: findings existentes e novos
  deltas estáveis; nenhuma repetição de gate, falha de coleta ou retrabalho de prompt.
- Única escrita: este MD; sem JSON novo, código, status/story/ledger/plano,
  subagentes, autofix ou nova frente. Hashes finais dos dois fontes reconferidos.
- Zero Node/JS/npm/TSC/lint/test/build/pack/install/audit/DB/rede. G3 exact7/native1
  não é PASS; **G5 sem waiver, NOT_RUN**. Nenhum resultado anterior foi reescrito.
- Grounded-docs: **dispensa pela exceção de lógica interna/fixtures/asserts de API
  privada inalterada**; nenhuma API externa nova ou documentação externa consultada
  nesta frente. Nenhuma compatibilidade nova declarada.
- **Cleanup0 por não alocação:** sem TMP, child de produto, Pool/socket/HTTP/PG/
  container/network ou grupo gerenciado criado; sem inspeção de recursos alheios.
- **STOP em um report.** Parecer reutilizável por hash no fan-in; gates futuros
  pertencem ao despacho conjunto, não foram iniciados aqui.

Memória consultada: **sim, por reuso** de8438/f81/2470/407190/9c808/9636 no contexto
atual; sem consulta remota, nova página ou handoff.
