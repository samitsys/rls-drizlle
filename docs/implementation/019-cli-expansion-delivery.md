# X01 — uso da CLI e estado da entrega

Implementação em06/11/2026, na worktree `x01-cli`, no mesmo pacote privado
`@rls-drizzle/tenancy-internal@0.0.0` e bin `tenancy-internal`.
**Story021 (antiga019/CLI): Done no recorte local experimental; QA R8 PASS. Sem release ou suporte geral.**
O [ID canônico021](../stories/021-cli-expansion-x01.md) evita colisão com019/Observe;
nomes `019-cli-*` de provas/artefatos/execuções são históricos e permanecem intactos.
Fonte do resultado: [QA R8](../qa/019-cli-expansion-x01-review-r8.md), complementada
pelas matrizes source/PG [R4](../qa/019-cli-expansion-x01-review-r4.md).

## Comandos disponíveis

Exemplos para o bin instalado do artefato local, não um homônimo remoto.
Inventário, planos e diretório de destino devem ser preparados conscientemente.
O diretório de artefatos deve **preexistir**, ser local confiável e sem escritor
concorrente; a CLI não o cria. Nunca informar DSN em argv ou JSON.

```sh
tenancy-internal help init
tenancy-internal init --inventory inventory.json --out-dir ./rls-artifacts --dry-run --json
tenancy-internal init --inventory inventory.json --out-dir ./rls-artifacts --json
tenancy-internal check --inventory inventory.json --artifacts-dir ./rls-artifacts --json
tenancy-internal probe --inventory inventory.json --probe-plan private-probe.json --connection-env APP_RUNTIME --json
tenancy-internal indexes --inventory inventory.json --connection-env APP_RUNTIME --json
tenancy-internal batch --batch batch.json --json
```

- **init:** planeja e gera `rls.sql` + `rls.manifest.json`, sem conexão/apply.
  Preview informa estados, não imprime SQL. Default recusa o par se qualquer
  destino existir; `--overwrite` é consentimento explícito. Symlinks/hardlinks/
  arquivos especiais/colisão com input são recusados. Publicação por arquivo não
  é transação multi-arquivo; partial6 não significa par coerente.
- **check:** inventário externo obrigatório; compara os bytes regenerados dos dois
  artefatos no perfil fechado. SQL adulterado junto de hash atualizado não recebe0.
  Não é parser universal, verificação de SQL arbitrário ou selo “safe to apply”.
- **probe:** leituras conhecidas A/B, missing-before/after e multiconjuntos exatos,
  em sessão dedicada READ ONLY com GUCs LOCAL e role runtime restrita. Sem seed,
  DDL, DML, SET ROLE ou funções do operador. Guards de catálogo/policy/tipos/heap/
  índices antecedem leitura protegida; desconhecido não vira conformant.
- **indexes:** catálogo e recomendações estruturais somente; sem CREATE INDEX,
  deparse de expressão, EXPLAIN ANALYZE ou promessa de performance.
- **batch:** targets explícitos `doctor`, `probe` ou `indexes`; sem recursão,
  descoberta de DB ou comandos de escrita. Pré-valida todos os documentos/URIs.
 1–16 targets, concurrency1–4, deadline1000–120000ms; resultados na ordem de entrada.

Inventários V1/V2 e `inventory`/`doctor` preservam seus formatos1/2 e exits0–5.
Os cinco comandos novos usam schema3, inclusive erros de uso. Exit6 é reservado
a publicação parcial init e subset batch interrompido por deadline, nunca a um
single read-only ou apenas a resultados completos diferentes.

## Planos declarativos

Exemplo sintético V1 para uma tabela tenant de projeção `tenant_id`:

```json
{"version":1,"cases":[{"tableIndex":0,"contextA":{"tenant":"A"},"contextB":{"tenant":"B"},"expectedA":[["A"]],"expectedB":[["B"]]}]}
```

O operador fornece conteúdo esperado **independente** e contextos autorizados.
Adaptar multiplicidades aos dados conhecidos; não derivar o oracle da resposta
que se pretende verificar. Oracle vazio/não disjunto não prova isolamento.
V2 usa as dimensões dos bindings e a ordem das folhas USING. Arquivo de probe é
privado, regular/nlink1 e sem permissões group/other em POSIX; contém segredos e
não deve ser anexado a logs/relatórios. A CLI não autentica principals da aplicação.

Exemplo batch; paths relativos resolvem contra o arquivo do plano:

```json
{"version":1,"concurrency":2,"deadlineMs":30000,"targets":[{"command":"doctor","inventoryPath":"inventory.json","connectionEnv":"APP_RUNTIME"},{"command":"indexes","inventoryPath":"inventory.json","connectionEnv":"APP_RUNTIME"}]}
```

ENV selecionada explicitamente; sem `.env`, DATABASE_URL automático, PG* ou
`.pgpass`. Schemas completos, limites, precedências e subset SQL:
[desenho019](019-cli-expansion-design.md), §§2–6; [ADR0012](../decisions/0012-cli-expansion-x01.md).

## Resultado observado

| Prova | Resultado e alcance |
| --- | --- |
| R8 lint | native0, zero warnings/errors |
| R8 typecheck | native1; somente quatro TS2420 exatos admitidos pelo ADR0010 |
| R8 units/FS |1047/1047, native0 |
| R8 build | wrapper0; checker1/emitter2 condicionados; não TSC strict PASS |
| R4 doctor |162/162, incluindo37 V1 e24 V2 conectados; reutilizado por hash, não recontado como R8 |
| R4 PG X01 |53/53, incluindo positivos A/B/multiplicidade/LOCAL/rollback/guards/índices/batch/sinais; reutilizado por hash, não recontado como R8 |
| R8 offline | Validators integrais sobre preimages reais R7 concluídos em2932ms totais observados, mesmo budget30000ms |
| R8 consumidor |77/77 PASS, entry e wrapper EXPERIMENTAL_READY_FOR_QA/native0 |
| R8 exemplo |75/75 PASS, mesmo entry/wrapper e native0 |

São **32 casos X01 aprovados por instalação**,64 no total, incluindo os dois
faults em cada modo. No conjunto instalado:152 PASS, zero FAIL/BLOCKED/NOT_RUN.
Negativos instalados23 legados +11 contextuais executados no consumidor Nest,
sem alegar segunda execução no exemplo. Cleanup real concluído em todas as lanes.

Artefato fresh, privado/UNLICENSED,71 membros/70 outputs/bin0755:

```text
docs/qa/evidence/019-cli-expansion-x01/r8/consumer-retained/rls-drizzle-tenancy-internal-0.0.0.tgz
SHA256 9bb79db53155b8befdde6af56760fd05e4a8ec7977848ac7a327c37b11379291
```

O exemplo usou literalmente o mesmo arquivo; não houve segundo pack. Bytes
distribuídos coincidem com R4–R7 porque só testes mudaram, mas receipts/pack authority
R8 são atuais. O tgz anterior014/017 `08d00b5a…` não é evidência X01.

Versões observadas, sem atualização nesta frente: Node26.13.0, npm11.20.0,
TS7.0.2, pg/@types/pg8.23.1, Nest12.3.3, Drizzle1.0.0-rc.5 exata,
mysql2dev3.24.6 e PostgreSQL18.6. Strict/EOPTtrue e skipLibCheckfalse mantidos.
Documentação grounded reutilizada: Node26.13.0, pg8.23.1 e PostgreSQL18/alvo18.6.

## Faults instalados concluídos e limites

1. **K-X01-MISSING-AFTER PASS nos dois modos:** proxy privado injeta DataRow
   previamente observada na quarta leitura; bin real retorna1/PROBE_LEAK.
   Witness aplicado, ROOT1, quatro leituras físicas e auth/ausência/cleanup true.
   **Fault de protocolo/integridade do cliente, não policy DB vazando fisicamente.**
2. **K-X01-CLEANUP PASS nos dois modos:** erro real de comando no root rollback
   do probe via proxy fechado; global3/CLEANUP_FAILED preserva vetor `[1,3,5,null]`,
   finding anterior e alvos interrompido/não iniciado. Witness aplicado, ROOT2
   agregado, quatro leituras e auth/ausência/cleanup true. Erro reportado pelo
   produto não é falha do teardown físico final, que terminou de fato.

O usuário autorizou completar os testes, não aceitar lacunas. Não restam esses
BLOCKED: quatro provas efetivas R8 e finalização independente nos dois modos
fundamentam o aceite AC1–10 do recorte. R5 CONCERNS e R6/R7 FAIL/CANCELLED são
históricos imutáveis, não convertidos em PASS. Não houve novo waiver ou aprovação
autoral. A checagem integral de emissões sobre preimages R7 passou antes das duas
instalações R8; o tempo observado não é benchmark geral de performance.

Os próprios entries e wrappers R8 terminaram0 após report-check/emission-check,
sem inferir exit0 apenas dos casos funcionais. Tipagem continua native1/exatos
quatro TS2420 e emissão condicionada native2: o aceite **não é TSC strict PASS**,
G3 estrito, compatibilidade geral, licença pública ou autorização de publicação.

READ ONLY não é sandbox; plano não autentica membership; sem garantia universal
de writes, SQL arbitrário, admin/DDL/FS hostil concorrente, resposta TEXT hard-cap
ou performance. Readiness após autenticação não prova cancelamento de SQL já
executando. Testes de instrumentação não devem motivar enfraquecer esses guards.

## Registro das execuções e motivos

Os detalhes, sessões, hashes, allowlists e comandos estão no ledger
`.aiox/integrated-execution.json`, frentes `x01-*`, e nos relatórios citados.

| Execução | Motivo / classificação |
| --- | --- |
| Bootstrap WT | Uma instalação normal lock-frozen e preflight Docker; isolamento da frente Nest018 |
| SM/PO inicial | Preparar story019 Draft e ACs; falhas próprias de localização sem testes |
| Architect | Decisão nova ADR0012 e desenho antes do código |
| SM/PO continuação | Revisar finais novos, congelar allowlist/matriz; falhas próprias de patch |
| Dev inicial | Implementação autorizada, checkpoint argv/output preservado |
| Redispatch produto | Pedido novo do usuário para paralelizar, sem descarte/replay |
| Unit/FS | Autoria independente de testes/goldens, sem execução |
| PG/harness | Autoria real de integração/host fechado; integração com final instalado novo |
| Instalado inicial | Autoria dos casos e validator independente |
| Instalado fixture | Dependência real: atualizar fullReportFixture/mutantes, ampliar allowlist pontual |
| PG digest | Finding próprio de instrumentação: canônico indent2+LF, sem replay |
| Instalado host | Final PG novo: ligar seis cenários, manter dois faults BLOCKED |
| QA segurança | Revisão estática independente do código congelado; nenhum finding confirmado nesse escopo |
| QA R1 | Primeira execução; finding ACK LOCK e cinco warnings;1043 units/PG36 de53 |
| Dev fix R1 | Finding: ACK exato e dois warnings source; sem teste autoral |
| PG fix R1 | Finding: dois warnings de supports; sem teste autoral |
| Instalado fix R1 | Finding: warning de regex; introduziu TS18046, capturado na R2 |
| QA R2 | Finding/código novo: lint0, emissão bloqueada pelos TS18046 |
| Coordenador narrowing | Finding: uma linha interna terminal, sem casts/flags relaxadas |
| QA R3 | Finding/código novo:1043 units verdes; falha própria de coletor omitiu interlocks |
| QA recovery1 | **Falha própria de instrumentação**: preparação normal inevitável e doctor; quatro gates verdes reutilizados, sem rerun |
| Coordenador legado | Finding: dois testes init/check ainda exigiam schema1; produto intacto |
| QA R4 | Finding/teste novo:doctor162/162,PG53/53; consumidor parou na colisão de fixture |
| Coordenador namespace | Finding: segregar arquivos offline sem remover O_EXCL/NOFOLLOW |
| QA R5 | Finding/teste novo: consumidor/exemplo atuais; doctor/PG verdes R4 reutilizados |
| Reconciliação documental R5 | Estado CONCERNS registrado, sem apagar lacunas ou repetir gates |
| Host dos faults | Nova autorização explícita para completar, não aceitar lacunas; modos fechados de protocolo existentes e witnesses reais |
| Wiring dos faults | Dois casos instalados, validators/fixtures/mutantes; sem execução autoral |
| QA R6 | Código novo autorizado: faults aplicados; expectativa errada do doctor interrompido5 gerou FAIL |
| Coordenador expectativa | Finding X01-R6-01: preservar global3/probe3 e exigir doctor5/CANCELLED, sem mudar produto |
| QA R7 | Finding/testes novos: consumidor77 casos PASS, finalização independente bloqueada e wrapper interrompido |
| Recuperação R7 | **INFRA/provedor e timeout externo**; gates/consumidor não repetidos, cleanup ownership-bound e um diagnóstico offline localizaram X01-R7-01 |
| Remediação validator | Finding X01-R7-01: snapshots locais seguros/lookup validado e regressões de escala, sem retirar checagens |
| QA R8 | Código novo: quatro gates, um offline com preimages reais R7 e duas instalações normais do mesmo tgz; source/PG verdes reutilizados |
| Reconciliação final R8 | Parecer independente PASS, status/checklist/File List/documentação, sem rerun de gates |

Falhas de coleta/parser/localização não são findings de produto. Retries dentro
das rodadas QA:0; correções acima ocorreram somente após entrega consolidada.
Sem publicação, commit, push, PR, merge na origem ou alteração da frente Nest018.
Fechamento e hashes da última validação:
`docs/implementation/evidence/019-cli-expansion-closure-r8.json`.
O registro `019-cli-expansion-final-reconciliation.json` é snapshot anterior R5,
preservado, não o estado vigente após completar os testes.
**Memória consultada: sim** — guards013/014, evolução015–017, ADR0010 e resultados
da tarefa reaproveitados; nenhum handoff paralelo consumido como autorização.
