# QA independente — aceite adicional TS2420 (somente documental)

**Verdict: PASS_DOCUMENTARY_ONLY. Sem findings acionáveis.** O registro reproduz a
nova decisão humana e limita sua aplicação à união exata das sete tuplas no pin
RC.5. **Não é PASS/Done da009, aprovação do pipeline em implementação, compilação
estrita ou G3 integral/G4/G5.** Revisor: **Quinn (@qa)**, distinto do autor Orion.
Data: **04/11/2026 UTC**.

## Rastreabilidade dos critérios

| Critério | Resultado documental |
| --- | --- |
| Autorização exata | A delegação atual informa a pergunta explícita e a resposta via question tool **“Aceitar quatro TS2420”**; AGENTS/ADR0007 registram esse mesmo aceite, sem inferi-lo da autonomia ou do limite de agentes. Não foi buscado transcript externo do question tool. |
| Quatro novas tuplas | Paths/linha/coluna/TS2420 e **mensagens multilinha literais** do ADR0007 coincidem exatamente com `009-type-blocker.json` e `phaseB.publicContract.newDiagnostics`. Não houve aproximação por código, basename ou contagem. |
| União com ADR0005 | As três tuplas TS2307 originais continuam iguais. União de **sete identidades distintas**, sem duplicata. Admissão com erro exige multiconjunto exato; ausência parcial/duplicata e novo diagnóstico continuam bloqueantes. |
| Sem ampliação indevida | Somente `drizzle-orm@1.0.0-rc.5` exato. Erros locais, TS2578/globais, outro path/posição/mensagem/versão, os 70 erros históricos e warnings de lint não estão aceitos. |
| Rigor e histórico | Base atual com hash anterior intacto: strict=true, skipLibCheck=false, exactOptionalPropertyTypes=true, noEmitOnError=true. Checker noEmit permanece no desenho e no snapshot QA anterior; configs em escrita não foram inspecionadas. Exits/logs históricos não mudaram. |
| Emissão condicionada | ADR0006 mantém checker integral e emissor separado em staging owned, classificação/exits reais, hashes, completude, recibos/negativos e recusa de stale outputs. Só o conjunto três→sete é supersedido; não se autoriza emissão indiscriminada ou novo contorno. |
| Coerência canônica | AGENTS, README, arquitetura, compatibilidade, ADRs0005/0006/0007, desenho009 e preâmbulo dos AC009 possuem atualização explícita para sete. Corpos anteriores são históricos, não limite total vigente. |
| Claims | Native FAIL permanece; aceitação não significa tsc PASS, correção upstream, suporte ou garantia RLS. Demais verificações G3 PENDING/obrigatórias e G4/G5 sem waiver. Nenhuma transição de story. |

## Identidade das tuplas

Paths relativos à raiz física verificada de `drizzle-orm`. A evidência própria
preserva as **sete mensagens completas**, incluindo whitespace e detalhamento dos
quatro TS2420; foram comparadas como strings, não só seus títulos.

| Path:linha:coluna | Código | Classe / propriedade ou módulo |
| --- | --- | --- |
| `cockroach-core/policies.d.ts:14:15` | TS2420 | CockroachPolicy / CockroachPolicyConfig / as |
| `cockroach-core/roles.d.ts:7:15` | TS2420 | CockroachRole / CockroachRoleConfig / createDb |
| `pg-core/policies.d.ts:14:15` | TS2420 | PgPolicy / PgPolicyConfig / as |
| `pg-core/roles.d.ts:8:15` | TS2420 | PgRole / PgRoleConfig / createDb |
| `singlestore/driver.d.ts:8:47` | TS2307 | mysql2 |
| `singlestore/driver.d.ts:9:60` | TS2307 | mysql2/promise |
| `singlestore/session.d.ts:9:79` | TS2307 | mysql2/promise |

A causa registrada continua a incompatibilidade das declarations sob exact optional,
não um defeito demonstrado do executor. O aceite humano aceita esse risco delimitado;
não corrige declarations nem autoriza desligar o flag. Também não permite aceitar
genericamente todos os TS2420 de policies/roles.

## Pontes atuais e preservação histórica

- **ADR0005:3–5** mantém as três tuplas e aponta a admissão vigente de sete.
- **ADR0006:3–5** supersede só o conjunto; os controles do corpo são preservados.
- **009-emission-design:3–6** manda aplicar a união exata aos trechos históricos de
  três, inclusive exemplos `accepted=3`; estes não são o contrato operacional atual
  sem considerar a nota posterior. Não é necessário reescrever todo o snapshot.
- **Story009:42–46** aplica a supersessão aos AC4/5, sem declarar implementados os
  critérios ainda abertos. O corpo/Dev Record de faseB permanece histórico BLOCKED.
- **README:21–26**, **compatibilidade:25–30** e **arquitetura:45–51** explicitam
  sete e os limites. Os parágrafos/condições antigos de três são lidos sob essas
  pontes; não foram tratados como revogação do aceite humano novo. AGENTS:104 é
  diretamente a política vigente de sete.

Removendo **em memória somente as notas novas iniciais**, os corpos dos ADRs0005 e
0006 recuperam exatamente os hashes anteriores:

| Corpo preservado | SHA256 |
| --- | --- |
| ADR0005 | `0c84c95bbf86736a2b94fe19fb404586dae5dfb13c35dd457c44e9e4c3dfea62` |
| ADR0006 | `e8d350828dc9ad1ccef89874b54fd015da68573b63a712dac77caca668cf054a` |
| Base atual | `70f2711d19eac74e66b12a57db7d9786651e8e1043ce3b4329bbca7a30f1e036` |

O relatório QA009 anterior continua **BLOCKED sob a política de então**, sem
reclassificação. `009-type-blocker.json` mantém SHA256
`11a726defe2836cd3f314adcd75ea54d6fac5d5d08288d637fe613b4e9424934`:
typecheck integrado **exit1, sete upstream/zero locais**; lint **exit1**. Aceite novo
não altera esses resultados. Os seis ajustes de lint009 informados e o lint/foco
de 30 testes013 são trabalho posterior de outros owners, **não revistos/aprovados
como código por este parecer** e não prova de G3/CLI conectada.

Archive faseB integralmente decodificado novamente **só para comparação documental**:
111267 bytes, SHA256
`1e430dd8209c00d29b6beb17b45ad8a46dacae9af51708f581ae16623bb7a360`.
Não houve subprocesso do compilador. Logs006 mantêm os hashes conhecidos; checker
focal/minimal e emissor caracterizado anteriores permanecem evidência histórica,
não emissão atual do produto. Snapshot `phaseB` e hash do arquivo contendo-o foram
identificados separadamente, pois o autor pode acrescentar fases posteriores.

## Comandos, arquivos e limites

Somente dois artefatos novos desta revisão:

- `docs/qa/009-extended-waiver-review.md` — este parecer.
- `docs/qa/evidence/009-extended-waiver.json` — tuplas, comparação, hashes dos nove
  documentos, histórico preservado, comandos/limitações e ausência de recursos.

SHA256 da evidência própria:
`5e9007ebbc74fb648616e7186df82c0063b60a855ae3cdaba2fccb03b40a2aeb`.

As chamadas próprias foram Node inline por binário absoluto **26.13.0**, cwd
`/Users/satanare/dev/rls-drizzle`, apenas leitura/hash/regex/Brotli/links locais:

| Execução | Motivo | Exit |
| --- | --- | ---: |
| Verificação documental inicial | **falha própria**: o predicado exigiu backlink ADR0007 inclusive do próprio ADR0007; não era finding do autor | 1 |
| Verificador documental corrigido | Tuplas literais, união, corpos/hash, pontes, fences/whitespace e 91 destinos de links locais; **21:57:06.850Z–21:57:06.974Z** | 0 |
| Conferência pós-escrita | JSON/sete tuplas, nove hashes canônicos ainda iguais, QA anterior/logs006 preservados e fences/whitespace; **21:59:58.828Z** | 0 |

O predicado foi corrigido somente na consulta inline. Não houve nova rodada de QA,
retrabalho de prompt, gate/probe repetido, alteração autoral para obter verde ou
script auxiliar persistido. Links foram conferidos por existência do destino local;
**não se declara validação de conteúdo de anchors nem acesso HTTP**.

Não li source, manifests ou configs/pipeline em escrita; nenhum novo lint/typecheck/
test/build, install, DB, emissão, rede, novo agente ou handoff MCP. Sem mudança de
story/lifecycle, gates existentes, ADRs/docs autorais, planos, source ou locks.
Não foram criados TMP nem subprocessos pelos verificadores Node: **zero recursos
owned e zero processos persistentes**, sem cleanup destrutivo necessário.

**Memória consultada: sim, contexto do coordenador reaproveitado** — query TS2420
anterior só trouxe a conversa atual; sem nova consulta ou handoff MCP neste recorte.

**Conclusão:** o registro documental pode orientar a implementação já autorizada
com sete tuplas, sem nova ampliação. A correção do pipeline e sua admissão efetiva
continuam dependentes de implementação e QA próprios; este parecer não os antecipa.
