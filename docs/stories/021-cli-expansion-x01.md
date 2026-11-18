---
story_id: "021"
depends_on: ["013", "014", "015", "016", "017"]
executor: "@dev"
quality_gate: "@qa"
quality_gate_tools: ["cli-contract-tests", "filesystem-safety", "readonly-postgres-probes", "same-tarball-installed-cli", "output-secret-canaries"]
preparation_readiness: "GO_IMPLEMENTATION_AFTER_COORDINATOR_TRANSITION"
delivery_readiness: "QA_R8_APPROVED_LOCAL_EXPERIMENTAL"
---

# 021 — Expansão CLI X01 no mesmo pacote/bin

**Reconciliação documental — 07/11/2026:** esta entrega usou o ID019 nesta
worktree; seu identificador canônico passa a021 para não colidir com019/Observe
da frente principal. Não é story nova, reabertura ou nova aprovação: status Done,
ACs, código e resultados anteriores permanecem. Os IDs/paths `019-cli-*` nos
pareceres, evidências, closures e execuções são históricos e não foram reescritos.
[Índice de identidades](README.md) e
[snapshot literal anterior](../implementation/history/019-cli-expansion-x01.story.md.snapshot).

## Status

Done

**Review → Done — coordenador, após QA R8:** Review conferido antes da transição;
parecer independente **PASS / deliveryApproved=true** lido integralmente e seus
hashes/freeze31/artefato reconferidos. AC1–10 atendidos no recorte local experimental.
Consumidor77/77 e exemplo75/75, native0;64/64 X01 e quatro faults efetivos PASS.
Validação independente de report/emissões finalizada nos dois modos. Nenhum
BLOCKED/FAIL/NOT_RUN atual, waiver novo, aprovação autoral ou dispensa de cleanup.
1047/1047 units; typecheck native1/exatos quatro TS2420 e build condicionado1/2
preservados. Não é TSC strict PASS, suporte geral ou autorização de publicação.
[Parecer final](../qa/019-cli-expansion-x01-review-r8.md) e
[guia/execuções](../implementation/019-cli-expansion-delivery.md).

### Histórico das etapas anteriores — snapshots preservados

**Estado após QA R5 — 06/11/2026:** implementação entregue; **CONCERNS**, não
aprovação global. Trinta casos X01 disponíveis PASS por instalação do mesmo tgz,
sem casos FAIL/NOT_RUN; dois faults instalados por modo continuam BLOCKED.
Entries BLOCKED_EXPERIMENTAL, wrappers FAILED/PROCESS_FAILED/native1 preservados.
AC6/7/9 mantêm ressalvas e AC10 segue incompleto; **Review não foi promovido a Done**.
[Entrega/uso/registro de execuções](../implementation/019-cli-expansion-delivery.md).
Esse foi o encerramento da rodada R5; em seguida o usuário autorizou **completar**
os dois testes, não aceitar suas lacunas. Autoria do harness será retomada conforme
[plano complementar](../implementation/019-installed-fault-completion-plan.md),
mantendo Review e os BLOCKED históricos até validação nova. Sem waiver adicional.

**Freeze R6 — completar faults autorizado:** finais PG e instalado recebidos;
seis paths de testes/supports mudaram e25/31 permaneceram idênticos. Produto
distribuído não mudou. Agregado
`b12e4509c42f603f1c798d892465dd20492bdabd8c282ce78a81aaeab7b6b559`.
Os32 casos X01 estão ligados, com oito cenários do host e witnesses privados
obrigatórios. Placeholders BLOCKED foram retirados, sem PASS fabricado; QA
independente ainda precisa executar os dois faults e o cleanup real.

**QA R6 / freeze R7:** dois faults aplicados de fato no consumidor; missing-after
PASS/PROBE_LEAK1, cleanup físico completo em ambos. CLEANUP ficou FAIL porque
helper/validator/fixture exigiam3 no doctor interrompido, cujo contrato correto
retornou5/CANCELLED; global3/CLEANUP_FAILED e probe3 estavam corretos.
Finding X01-R6-01 corrigido somente nessas três expectativas, com mutante para
rejeitar relatório incorretamente3. Freeze31 R7
`c337f23ff9855ad1ef64cd36abdb80640b8e8fe3655f669d2b3d978e861d923e`;
produto e host PG intactos. R6 FAIL permanece histórico; QA R7 pendente.

**QA R7 — FAIL na finalização independente:** consumidor77 PASS funcionais,
incluindo32/32 X01 e os dois faults aplicados com cleanup físico completo.
X01-R6-01 resolvido. Entry não finalizou `checkRetainedEmissions`; wrapper
CANCELLED/SIGKILL não foi convertido em exit0 e exemplo ficou pendente. Finding
X01-R7-01 localizado offline; autor instalado remedia somente o custo quadrático
de validação por descriptor e suas regressões, sem remover nenhuma checagem.
[Plano da remediação](../implementation/019-retained-validator-remediation-plan.md).

**Freeze R8:** autor entregou snapshot local de descriptors seguros e lookup
validado do grafo sem varredura inteira por chave, com regressões5771/10051 e
mutantes. Dois paths de testes mudaram;29/31 intactos. Agregado
`e5877ae48af4565060771f9dc929d77b98e33c89a06c474a2d699c192a5bae01`.
Sem performance/PASS inventados ou execução autoral; QA primeiro confrontará
os retained R7 offline, preservando todas as checagens independentes.

**InProgress → Review — 06/11/2026, coordenador:** recebidos os quatro finais,
integrados os contratos e conferidos30 arquivos de código/teste/wiring contra os
hashes entregues. Freeze agregado `cd08199ea0658750f7f14b189dde514f4f7c86a9aaf0c7495e66ac7f09edf0a9`;
pins/configs intactos. Autoria concluída, não aprovação ou teste runtime. QA
independente recebe os gates e a análise de segurança, sem escritores de produto ativos.
Trinta novos casos instalados ligados e dois negativos `BLOCKED/UPSTREAM_BLOCKED`:
missing-after leak e cleanup fault sem mecanismo genuíno instalado. Positivos
missing-before/after e cleanup real continuam obrigatórios; QA avaliará as lacunas.

**QA R1 — FAIL, 06/11/2026:** X01-R1-01 HIGH (ACK `LOCK TABLE` vs retorno
`LOCK` do pg8.23.1) impede probes positivos; X01-R1-02 LOW (cinco warnings)
reprova lint. Units1043/1043; types native1/exatos quatro TS2420; build condicionado
wrapper0/checker1/emitter2; PG36/53, sem artefato instalado. Receipt test revogado
corretamente, sem bypass. Remediação despachada aos autores em paths disjuntos,
status Review preservado até reavaliação; nenhum AC promovido pelo autor.

**Freeze R2 — 06/11/2026:** correções dos três autores recebidas; conferidos
seis deltas e24 arquivos packages intactos. Agregado corrente
`29b23413364936a7895ce934105c4f0a876afceb396006a23c1123fcc7bcff60`.
Mesma QA executora retomada por findings reais/código novo; gates e lanes
serão reavaliados uma vez nesta rodada, mantendo brutos/parecer R1 imutáveis.
Não é aprovação das correções nem restauração do receipt revogado.

**QA R2 — FAIL / freeze R3:** lint0; dois TS18046 novos no sanitizer bloquearam
pretest/build (zero runtime R2). Finding X01-R2-01 corrigido pelo coordenador
com uma linha interna, `return fail()` no guard, sem casts/relaxamento ou mudança
da validação. Demais29 arquivos packages intactos; agregado R3
`495c92fc5cdefe8cba5a1d85a30644d4d81823e433f6e76b237618e39f294312`.
Mesma QA independente reavaliará por finding/código novo; Review preservado.

**QA R3 — CONCERNS / recuperação da instrumentação:** lint0, units1043/1043,
types apenas quatro TS2420 e build condicionado wrapper0. Doctor parou antes de
produto/DB porque o coletor omitiu os dois handoffs ENV; falha própria
QA-INSTR-R3-01, não finding do produto. Coordenador reconciliou main baseline
e host PG entregue, autorizou corrigir somente o coletor e regenerar o receipt
pelo pipeline normal. Gates R3 serão reutilizados, sem repetição integral;
restantes lanes continuarão no mesmo freeze. Não há aprovação ou tgz até aqui.

**Recuperação R3 / R4:** handoffs corrigidos; doctor159/162 com37/37 V1 e24/24
V2 conectados aprovados. Dois negativos legados de `init`/`check` ainda exigiam
schema1; finding X01-REC1-01 corrigido somente no teste, mantendo os validators
legados intactos. Freeze31 corrente
`24c49ea8930745860564aaafb6df09b7f073e027fc62cd3ce9b77b0495ecd8cc`;
os30 paths anteriores permanecem idênticos. QA retomada por mudança real do teste,
sem promover os positivos doctor a prova de probe X01 ou pacote instalado.

**QA R4 / freeze R5:** lint0, units1043/1043, doctor162/162 e PG X0153/53.
Consumidor falhou antes do usage X01 por colisão de `invalid.json` no harness
(X01-R4-01), não por RLS. Coordenador isolou somente os artefatos offline em
subdiretório único owned, preservando criação exclusiva e todos os negativos.
Freeze31 R5 `aa4e9ca9a2642c551296f3d7e1293aae03b522029ee17e1e74483d3e96715382`;
30 paths anteriores intactos. Nova QA focará gates do delta e consumidor/exemplo;
matrizes conectadas verdes R4 serão reutilizadas com seus alcances/hashes.

**Ready → InProgress — 06/11/2026, coordenador:** Ready registrado acima e
conferido nesta transição; início do delta Dev CLI-only conforme ADR0012/desenho019.
Modo de desenho encerrado; implementação autorizada pelo pedido X01 confirmado.
Sem execução de gates pelo coordenador e sem aprovação autoral.

**Draft → Ready — 06/11/2026, coordenador:** estado Draft conferido; finais
Architect e revisão SM/PO recebidos e lidos. Dez ACs, allowlist e matriz congelados,
dependências Done verificadas na preparação. GO de implementação, não QA de produto.

Preparação SM/PO em **06/11/2026**, limitada a esta story no worktree
`/workspace/operator/.local/share/opencode/worktree/a98b0a/x01-cli`.
**GO_IMPLEMENTATION_AFTER_COORDINATOR_TRANSITION:** revisão SM/PO do desenho final
concluída na continuação desta mesma preparação; ACs, allowlist e matriz abaixo
 congelados. **A revisão preservou Draft**; somente o coordenador pode transicionar e
despachar implementação. Não é aprovação QA ou evidência de X01 implementada. Ele controla
as transições `Draft → Ready → InProgress → Review → Done` e o ledger.

## Story / Executor Assignment

Como operador de uma aplicação consumidora, quero gerar artefatos RLS revisáveis,
verificar seu subset offline e executar diagnósticos opcionais de leitura sobre
targets explicitamente declarados, para preparar e inspecionar a configuração
sem migrations automáticas, escrita de dados ou falsa certificação de isolamento.

O usuário solicitou **“implemente a x01”**, confirmou o entendimento do recorte e
escolheu a **abordagem1: expandir a CLI existente no mesmo pacote/bin**.
O pacote continua `@rls-drizzle/tenancy-internal`, com bin `tenancy-internal`;
não criar outro pacote, outro bin ou uma aplicação SaaS. Executor futuro `@dev`;
desenho `@architect`; julgamento da entrega por `@qa` independente, nunca pelo autor.

## Fontes, baseline e dependências

- [Escopo e sequenciamento](../planning/scope-and-sequencing.md), **F07/F08,
  F12 e unidade X01**: inventário/diagnóstico, geração/check e harness seguro.
  A autorização específica acima promove o recorte descrito nesta story, não
  todas as propostas históricas da Etapa2.
- [Contrato CLI](../planning/cli-contract.md), **adendo vigente016/017,
  conexão, saída e geração/check futuros**: preservar V1/schema1 e V2/schema2,
  execução explícita, saída sanitizada e limitações honestas. Exit6/partial é
  proposta histórica, não contrato já implementado; sua adoção depende do desenho.
- [Arquitetura](../architecture.md), **estado vigente, evolução015–017 e budgets**:
  CLI separada do runtime; inventário declarativo não é autorização nem prova SQL.
- [ADR0012](../decisions/0012-cli-expansion-x01.md), lido integralmente, SHA256
  `88180f0ddf128b5d1bed88caa33f261da0fc281eb7d33561412b143996b28ac5`;
  [desenho019](../implementation/019-cli-expansion-design.md), lido integralmente,
  SHA256 `d06853063fa4a110e5a3869756e9a26c34c276a382ad559771e0ed96a9749333`.
  Finais recebidos do Architect, não WIP; hashes conferidos nesta revisão.
- [013](013-readonly-inventory-doctor.md) **Done**: CLI-fonte inventory/doctor,
  single target, catálogo read-only e perfis reconhecidos limitados.
- [014](014-local-package-candidate.md) **Done**: empacotamento e bin instalado
  experimental; reutilizar mecanismos, não emprestar aprovação de X01.
- [015](015-context-runtime.md), [016](016-context-doctor.md) e
  [017](017-context-delivery.md) **Done**: contexto tipado integrado, InventoryV2,
  doctor e entrega instalada. Preservar identidade protegida sem tenant fictício,
  bindings e distinção entre parsing e reconhecimento de policies.
- Baseline local: HEAD `cf8d84852bbb6355b2049d9a3b0c37747d123809`.
  README registra **988/988 tests, 88/88 casos instalados e 16/16 PG externos**
  em suas evidências próprias. São resultados anteriores, não testes desta story.
  Digest anterior do candidato:
  `08d00b5ad3a87d2e36f14ab374677f21dd169f1233849e60cec41536d0efecf2`.
  Mudança de produto exige candidato/evidência próprios; não chamar esse tgz de X01.
- [ADR0010](../decisions/0010-mysql2-and-undefined-type-admission.md) vigente:
  admissão experimental de **exatos quatro TS2420**, native1 e emissão condicionada
  native2; `strict:true`, `exactOptionalPropertyTypes:true`, `skipLibCheck:false`
  e negativos preservados. Não é TSC strict PASS; G4/runtime/cleanup sem waiver.

Versões da baseline, sem nova instalação ou reconferência externa nesta preparação:
Node26.13.0, npm11.20.0, TypeScript7.0.2, Nest12.3.3,
Drizzle1.0.0-rc.5, pg/@types/pg8.23.1, PostgreSQL18.6 e mysql2dev3.24.6.
Nenhum pin/driver novo é autorizado. Documentação externa das APIs afetadas deve
ser consultada via grounded-docs antes da implementação, nas versões aplicáveis.

## Escopo confirmado e limites

Inclui `init`, `check`, `probe` A/B opcional READ ONLY, `batch` de múltiplos
targets explícitos e `indexes` advisory. Sintaxe e schemas fechados do desenho019
§§2–6 são a spec de implementação: novos comandos usam schema3, enquanto os
relatórios inventory/doctor preservam1/2 e exits0–5. Exit6 aplica-se somente à
publicação parcial init e ao subset batch interrompido conforme sua precedência;
single read-only nunca emite6. Help global é aditivo; help específico antigo é preservado.

- `init` gera SQL para revisão humana; **não aplica SQL nem conecta ao DB**.
- `check` reconhece somente artefatos/perfis explicitamente suportados, offline;
  não é parser/validador SQL universal, `drizzle-kit check` ou selo “safe to apply”.
- Probes leem somente com consentimento explícito e oracle declarado suficiente;
  diagnóstico default continua catálogo, sem ler dados de tabela por omissão.
- Batch não descobre targets da rede/ambiente; cada target é declarado e limitado.
- Índices são diagnóstico/recomendação, sem `CREATE INDEX` ou outro auto-fix.
- Configuração é **JSON declarativo**, sem SQL fornecido pelo operador, callbacks,
  import de TS/JS, descoberta Prisma, template executável ou `.env` automático.
- Sem mudança de API runtime/root/drizzle/nest, integração Nest paralela018/ADR0011,
  website, transportes, benchmark, publicação, commit, push, PR ou recurso externo.
- Lógica de negócio permanece na aplicação; o DB é usado somente para persistência,
  integridade, segurança e consultas. Nem inventário nem probes autenticam principals.

## Acceptance Criteria

- [x] **AC1 — Expansão integrada e regressão preservada.** As capacidades X01 são
  acessíveis pela CLI do mesmo pacote/bin. `inventory` e `doctor` continuam atendendo
  seus contratos V1/V2 existentes, inclusive dispatcher explícito, privacidade,
  limites de reconhecimento e estados não conclusivos. A expansão não transforma
  doctor default em probe de dados nem introduz dependência CLI no runtime.
- [x] **AC2 — Input explícito, declarativo e sem efeitos em erro de uso.** Comandos,
  opções e configurações são validados antes de conectar/gravar; campos/versões/
  combinações desconhecidos, duplicatas, ambiguidades e limites excedidos não
  resultam em execução autorizada. Não executar configuração ou SQL de input.
  Conexões usam seleção explícita de segredo pelo nome da variável de ambiente,
  sem DSN em argv, fallback automático ou carregamento de `.env`.
- [x] **AC3 — Init produz plano e SQL revisáveis sem execução.** O operador consegue
  inspecionar o plano/estados dos dois artefatos antes de gravar e revisar o SQL
  produzido antes de qualquer aplicação externa. Preview não imprime SQL/segredos:
  expõe `planned`/`unchanged` conforme o desenho; conteúdo revisável fica nos artefatos.
  Preview/dry-run não cria nem altera arquivos e não abre conexão. No subset
  suportado, SQL e metadados gerados são coerentes com o inventário, com quoting,
  tipos, nomes/colisões e `USING`/`WITH CHECK` verificados; casos não suportados
  não recebem substituição silenciosa. A saída não promete aplicação segura.
- [x] **AC4 — Escrita local protege conteúdo existente e reporta parcialidade.**
  Arquivos existentes não são sobrescritos implicitamente. A política explícita
  de overwrite não permite seguir symlinks ou escapar dos destinos autorizados.
  Recusa, colisão, falha intermediária e cancelamento deixam resultado verificável
  do que foi ou não gravado, sem sucesso integral falso ou promessa de atomicidade
  multi-arquivo não demonstrada. Cleanup só remove temporários de ownership conhecido.
- [x] **AC5 — Check offline é limitado e não executa artefatos.** Artefatos
  reconhecidos são confrontados com intenção/perfil declarado, detectando alteração,
  falta e inconsistência nos elementos que o contrato anuncia verificar. Conteúdo
  desconhecido, incompreendido ou não analisado permanece explícito e não vira
  conformant por omissão. Não conectar ao DB, aplicar SQL, inferir shared do SQL ou
  afirmar equivalência semântica arbitrária. O inventário externo é obrigatório;
  regenerar e comparar bytes de SQL e manifesto, não confiar em hashes autodeclarados.
  SQL adulterado com hash atualizado e manifesto de outra intenção não recebem0.
- [x] **AC6 — Probes A/B opcionais têm oracle suficiente e fronteira READ ONLY.**
  Execução exige opção e targets/contextos/oracle declarados, validados como
  suficientes para distinguir A/B e detectar acesso cruzado sem evidência vazia.
  Contexto fica limitado à transação/conexão dedicada da role runtime efetiva;
  sem seed, DDL, DML, elevação administrativa ou funções arbitrárias. Oracle
  ausente/insuficiente, identidades equivalentes, dados ausentes ou superfície
  desconhecida não demonstram isolamento. Observação reporta somente o recorte
  realmente exercitado; contraprova com vazamento conhecido deve ser detectada.
  Guards de catálogo/identidade/dependências precedem deparse; reconhecimento
  completo, elegibilidade de heap/colunas/índices e lock/recheck precedem qualquer
  SELECT protegido. Unknown/custom/extra-policy impede leitura e execução de função.
  Comparar **multiconjuntos de tuplas e multiplicidades**, não só counts, inclusive
  lados A/B com mesma contagem; comprovar missing antes/depois e GUCs LOCAL limpas.
- [x] **AC7 — Batch é explícito, finito e preserva resultados individuais.**
  Múltiplos targets têm validação e resultado individual identificável sem expor
  segredos. Quantidade, trabalho concorrente, input/output e tempo por target e
  agregado possuem limites/deadlines documentados e testados. Timeout, target
  inválido, falha parcial e cancelamento não apagam resultados já obtidos nem viram
  sucesso global; trabalho não executado permanece distinguível. Nenhuma sessão
  ou contexto de A é reutilizado indevidamente em outro target.
  Todos os documentos/URIs são pré-validados antes da primeira conexão; inválido
  resulta2 global/zero targets. Deadline agregado para fila/ativos não dispensa
  aguardar cleanup nem esconde findings anteriores; misto completo não significa partial6.
- [x] **AC8 — Índices são recomendação limitada, nunca mudança automática.**
  A inspeção read-only distingue índice relevante observado, ausência no subset
  avaliado e evidência insuficiente/objeto desconhecido. Recomendações identificam
  alcance e limitações sem executar criação, alteração, análise de workload ou
  SQL fornecido pelo operador. Presença de índice não certifica RLS e sugestão
  não promete benefício de performance sem medição.
- [x] **AC9 — Outputs privados e lifecycle honestos em todas as capacidades.**
  JSON/texto/help/exits distinguem resultados completos, findings, input inválido,
  falha operacional, unsupported/inconclusive, cancelamento e execução parcial
  segundo o contrato novo revisado, sem alterar silenciosamente o legado. Canários
  de DSN/password, tenants/principals, contextos, linhas, SQL/params e erros nested
  não aparecem em relatórios/diagnósticos/logs; SQL revisável do scaffold é saída
  deliberada sem segredos, não dump de query ou dados reais. Cancelamento e erros
  encerram arquivos/clients/sessões/processos próprios com tempo finito. Cleanup
  falho impede sucesso e é reportado sem mascarar o erro primário.
- [x] **AC10 — Evidência própria source/PG/bin instalado e docs fiéis.** A matriz
  abaixo é executada sobre o candidato X01 identificado, com comandos, versões,
  exits nativos, hashes, resultados por caso e verificação de cleanup. O bin real
  instalado fora da árvore pelo mesmo tgz/digest exercita comandos novos e
  regressão V1/V2, sem invocar fonte local ou homônimo remoto. QA independente
  julga AC1–10; docs distinguem implementado, comprovado, experimental e unsupported.
  Resultados014/017 não substituem essas provas nem autorizam suporte geral/release.

## Testing — matriz congelada AC → prova (plano original; resultados finais em QA R8)

| AC / desenho019 | Unit/contrato | Filesystem/processo | PostgreSQL18.6 real | Bin instalado do mesmo novo tgz |
| --- | --- | --- | --- | --- |
| AC1 / §§1–2,6 | Snapshots V1/V2/exits0–5 e help específico antigos; help global aditivo/schema3 novo | Import/help sem conexão ou mutação | Doctor legado V1/V2 e reconhecimento preservados | Repetir inventory/doctor V1/V2 e help, além de todos os novos comandos |
| AC2 / §§2–3 | Flags por comando, duplicatas escaped/unknown, shapes/limites, ENV/URI estritos; inválido sem env lookup/connect/write | JSON limitado/UTF-8, non-symlink e ProbePlan privado POSIX/nlink1 | Batch com um input/URI inválido abre zero sessões | Usage/schema/exits e canários em inputs inválidos |
| AC3 / §§3.1,4 | Golden fonte independente V1/V2, quoting/63bytes/colisão, determinismo; custom/allOf4→4; shared sem DDL | Snapshot dry-run sem staging/mkdir/chmod/utimes; estados planned/unchanged | Somente harness aplica SQL gerado em objetos preexistentes owned e comprova RLS/role reais; init nunca conecta | init dry-run/write→check no sandbox externo; artefatos revisáveis sem SQL bruto no output |
| AC4 / §4 | Projeções de states/exits e precedência partial/cancel/cleanup | Destino existente recusa par; overwrite explícito; symlink/ancestor/hardlink/FIFO/input=output; fault antes/entre publicações/close/cleanup;6 sem apagar dados existentes | Não aplicável: geração offline | Conflito/overwrite e recusa de symlink reais; fault parcial determinístico se necessário por seam privado de teste, sem flag pública de fault |
| AC5 / §§3.1,4 | Intenção externa, perfil desconhecido4; renderer não derivado do SQL-alvo | SQL+hash adulterados, manifesto de outra intenção, trailers/CRLF/missing, erro de close; comparar bytes de ambos; sem DB | Não aplicável: check offline | Tamper+hash atualizado→1, outra intenção→1 e check positivo próprio |
| AC6 / §§3.2,5 | A=B canônico/array reordenado rejeitado; oracle vazio/não disjunto4 antes da leitura; multiconjuntos e duplicatas | Plano privado não copiado/logado/hasheado; erros e reads limitados | A/B de mesma contagem com conteúdo distinto; multiplicidade/missing antes-depois/preexisting GUC; ACK/setter/rollback; custom function/index/type/AM/extra-policy sem SELECT protegido nem execução de função, por contador/trace **privado** independente | Positivo A/B V1/V2, insufficient/unknown, missing-after e canários; negativo de permissão não substitui positivo |
| AC7 / §§3.3,6 | Toda matriz de precedências; entradas duplicadas, 1–16 targets, concurrency1–4, FIFO/ordem de relatório, deadline1000–120000ms | Nenhum arquivo publicado por batch; resultados já concluídos preservados | Clientes distintos; máximo concorrente; deadline/cancel após auth interrompe ativos/fila, aguarda end/socket e sessões ausentes | Misto completo preserva1/3/4 sem6; subset deadline6, cancel5, cleanup falho3; resultados por target e não iniciados explícitos |
| AC8 / §§5–6 | OIDs/attnums/leading vs INCLUDE, valid/ready/live, partial/expression/AM/opclass, limite4096 e excesso4 | Sem arquivo SQL/recomendação executável | Índices presente/ausente/custom/partial/expression/INCLUDE; somente catálogo; ausência advisory não muda status RLS | indexes positivo/advisory/unsupported e privacidade sem nomes/OIDs |
| AC9 / §§4–6 | Schema3 fechado/códigos/índices, stdout JSON único e stderr seguro; precedence3/5/1/4/0 e6 delimitado | Canários, falha close/cleanup, SIGINT/SIGTERM e resíduos owned ausentes | Cancel conectado após auth, deadline/falha real; READ ONLY/ACK/roles; rollback/root/end/socket/listeners/timers drenados | Canários em todos os outputs; cancelamento conectado (não só startup), estados escritos explícitos e teardown verificado |
| AC10 / §7 | Todos os casos novos e negativos antigos preservados; tsc nativo não reclassificado | Inputs/outputs próprios com hashes e ownership; sem receipt stale | Oracle independente não aprende expected do catálogo/resultados do produto; recursos novos limpos no mesmo run | Artefato novo/digest único, instalação fora da árvore e bin real; cada contrato novo anunciado exercitado, sem fonte local/npx remoto |

Units/FS: `packages/tenancy/tests/cli-x01.test.ts`, com regressão ajustada em
`cli-contract.test.ts` apenas para reconhecer os novos comandos sem enfraquecer
invariantes antigos. PG/processos: `packages/tenancy/tests/cli-x01.integration.ts`;
registrar chave privada `cli-x01` no mapa de `scripts/run-tests.mjs` para selecionar
esse entrypoint, sem novo npm script/config/supervisor. Instalado: adicionar casos
X01 ao fluxo existente `installed-consumer.integration.ts`/`support/installed-consumer.ts`,
com helper privado `support/cli-x01-installed.ts` se necessário. Validadores de
relatório independentes não podem apenas aceitar o output novo sem suas assertivas.

Provisioning/mutações das contraprovas pertencem **somente ao harness privado de
teste**, em recursos novos owned, fora do produto/probes. Reutilizar coletores e
fixtures existentes se suficientes; falta de boundary não autoriza SQL admin
genérico ou alteração de fixtures compartilhadas sem acordo de ownership.
Setup-failure, erro e cancelamento exigem teardown na mesma execução e verificação
de ausência por IDs conhecidos. Recurso externo/existente não é alvo autorizado.

Após freeze de código, QA executará uma rodada dos gates aplicáveis
`npm run lint`, `npm run typecheck`, `npm test` e `npm run build`, mais as lanes
afetadas acima pelos runners acordados. Preservar admissão ADR0010 e exits nativos;
não repetir gates pelo principal antes da QA, não relaxar flags, neutralizar
negativos ou promover os quatro diagnósticos aceitos a TSC PASS. Rodar units/FS
no fluxo `npm test`, PG/processos pelo runner existente após registro da lane privada
`cli-x01`, regressão real por `npm run test:doctor` e instalado por
`npm run test:consumer`/`npm run test:example` com o mesmo artefato corrente.
Não adicionar scripts de package.json. Compilação focal pg-only, quando usada,
exige native0; não serve para chamar o pacote inteiro de TSC PASS.

## Tasks / Subtasks

- [x] Preparar Draft com escopo confirmado, dependências Done, dez ACs, limites,
  matriz de testes e File List planejada; sem código ou aprovação do produto.
- [x] Receber e ler integralmente os dois finais Architect, conferir hashes e
  reconciliar AC1–10 sem ler WIP.
- [x] Revisão SM/PO concluída nesta mesma sessão:
  `GO_IMPLEMENTATION_AFTER_COORDINATOR_TRANSITION`; status Draft preservado.
- [x] Congelar allowlist exata, restrições de ownership e matriz AC→provas/runners
  para despacho Dev pelo coordenador; não autoriza execução nesta revisão.
- [x] Coordenador conferiu estado e registrou Draft→Ready→InProgress; Dev despachado
  na sessão `ses_e4daac453ffe9ywIqKyoGheByN` com allowlist/matriz congeladas.
- [x] Implementar capacidades e autorar testes de X01 no recorte congelado; correção,
  isolamento e lifecycle ainda dependem da QA, não são comprovados por esta marca.
  - Redistribuição por pedido do usuário (até6 agentes): produto na sessão Dev
    original; Unit/FS `ses_e4da5cd29ffe22yxdoLMsum3m9`; PG/harness/lane
    `ses_e4da53fe6ffeti5pMyYu2CZKbd`; instalado/runner
    `ses_e4da4b92effek6N5xFtGfXo4K9`. Quatro writers com paths disjuntos conforme
    ledger; nenhum teste anterior descartado ou repetido. QA somente após fan-in.
- [x] Produzir candidato e provas source/filesystem/PG/bin instalado próprias,
  sem declarar aceite integral: tgz `9bb79db53155b8befdde6af56760fd05e4a8ec7977848ac7a327c37b11379291`.
- [x] Submeter freeze à QA independente, tratar findings reais e atualizar evidência.
  - Freeze submetido em06/11/2026; QA de execução e revisão de segurança serão
    uma rodada independente, sem gates duplicados. Dois faults instalados sem
    mecanismo genuíno permanecem explícitos, não geram PASS sintético.
- [x] Reconciliar docs, checklist e File List real; Review→Done após aprovação
  independente R8, AC10 concluído no recorte local experimental, sem waiver novo.

## Reconciliação das evidências finais

[QA R8](../qa/019-cli-expansion-x01-review-r8.md) e seu JSON são o parecer vigente;
R1–R7 permanecem snapshots próprios. ACs marcados correspondem ao recorte
verificado pela QA, não garantias universais ou contagens herdadas da014.
AC6/7/9/10 agora incluem `K-X01-MISSING-AFTER` e `K-X01-CLEANUP` observados nos
dois modos com witnesses aplicados, ROOT/read counts e cleanup físico completo.
São faults de protocolo do cliente instalado, não vazamento físico de policy.

R8: lint0; typecheck native1/exatos quatro TS2420; units1047/1047; build wrapper0
checker1/emitter2. R4 reutilizada sem repetição: doctor162/162 e PG X0153/53,
produto e caminhos source/PG intactos, com prova dos corpos compilados R6 por hash.
R8 instalado: consumidor77/77 e exemplo75/75 PASS, ambos native0;152 PASS agregados,
sendo64 X01 e quatro faults reais. Validação independente sobre preimages R7
concluiu no mesmo budget30s antes das instalações; finalização normal nos dois
modos. Não é TSC strict PASS. Cleanup real concluído e artefato idêntico nas duas
instalações. Todos os findings resolvidos segundo a QA, sem substituir provas por
marcadores, apagar snapshots ou contar BLOCKED como PASS. Sem release/push/merge.

## File List real — freeze31 e documentação

Manifesto completo path/SHA31: `docs/qa/evidence/019-cli-expansion-x01/r8/freeze-before.json`.
Agregado `e5877ae48af4565060771f9dc929d77b98e33c89a06c474a2d699c192a5bae01`.

- Produto11: `packages/tenancy/src/cli/{argv,index,output,doctor,catalog,artifacts,artifact-files,probe,batch,indexes,session}.ts`.
- Entrypoints/testes6: `packages/tenancy/tests/{cli-contract.test,cli-x01.test,cli-x01.integration,doctor.integration,installed-consumer.integration,package-content.test}.ts`.
- Supports5: `packages/tenancy/tests/support/{postgres-harness,rls-fixture,cli-x01-fixture-cases,installed-consumer,cli-x01-installed}.ts`.
- Fixtures8: `packages/tenancy/tests/fixtures/cli-x01-{inventory-v1,inventory-v2,probe-v1,probe-v2,batch}.json` e `cli-x01-{v1,v2,fixture}.sql`.
- Wiring1: `packages/tenancy/scripts/run-tests.mjs` (lane privada cli-x01).
- Coordenação: `.aiox/integrated-execution.json`, esta story, `docs/decisions/0012-cli-expansion-x01.md`.
- Desenho/autoria/proveniência: `docs/implementation/019-cli-expansion-design.md`, `019-worktree-bootstrap.json`,
  `019-cli-expansion-x01.md`, `evidence/019-cli-expansion-x01.json`,
  `019-cli-expansion-x01-r1-fixes.md`/`evidence/019-cli-expansion-x01-r1-fixes.json`,
  `019-cli-expansion-x01-r2-fix.md`, `019-cli-expansion-x01-legacy-test-fix.md`,
  `019-cli-expansion-x01-installed-fixture-fix.md`, `019-cli-expansion-delivery.md`,
  `019-installed-fault-completion-plan.md`, `019-installed-fault-expectation-fix.md`,
  `019-retained-validator-remediation-plan.md` e `evidence/019-cli-expansion-closure-r8.json`.
- Docs reconciliadas: `README.md`, `docs/{architecture,security,compatibility}.md`,
  `docs/planning/{cli-contract,scope-and-sequencing}.md`.
- QA: `docs/qa/019-cli-expansion-x01-security-review.md`, pareceres de execução
  R1–R8, R3/recovery1 e R7/recovery1, seus JSONs `docs/qa/evidence/019-cli-expansion-x01*.json`,
  brutos/receipts/tgz em `docs/qa/evidence/019-cli-expansion-x01/`.

`main.ts`, run-consumer/run-example, manifests/lock/configs/pins, root/drizzle/nest,
website, parent018 e consumidor NestJS externo não foram alterados pela X01. Outputs ignorados foram
produzidos somente pelos pipelines. Mudança final apenas documental não requer
rerun: última validação do código é R8 no agregado acima; native typecheck1 não
é reclassificado como TSC strict PASS. Execuções/motivos/classificações:
[registro da entrega](../implementation/019-cli-expansion-delivery.md)
e ledger, frentes `x01-*`.
Fechamento atual e hashes dos logs da última validação:
`docs/implementation/evidence/019-cli-expansion-closure-r8.json`.
`019-cli-expansion-final-reconciliation.json` permanece snapshot R5 histórico.

## Dev Notes / revisão final de prontidão SM/PO

**GO_IMPLEMENTATION_AFTER_COORDINATOR_TRANSITION**, em06/11/2026. Nenhum finding
de desenho com impacto real em RLS, instalação ou funcionamento/confiabilidade
identificado nesta leitura. Isso é prontidão de spec, não prova de produto.
Nenhuma pendência funcional exige nova pergunta ao usuário. Falta somente o
coordenador efetuar sua transição/despacho; todos os ACs de produto seguem abertos.

Reconciliação integral, referências por linhas dos finais cujos hashes constam acima:

| ACs | Decisão revisada / evidência de desenho |
| --- | --- |
| AC1/2 | ADR0012 L29–46; desenho L21–59, L102–115: mesmo bin/pacote, formatos antigos preservados e schemas/argv novos fechados; validação antes de efeitos |
| AC3 | Desenho L61–74, L119–159, L272–284: par SQL/manifesto canônico, subset fechado e plano sem writes. Precisão do Draft: preview é **plano/estados**, não conteúdo SQL em stdout; SQL gravado é revisado antes da aplicação externa, que a CLI nunca faz. Não introduzir flag/contrato de preview diferente |
| AC4 | Desenho L147–170, L286–288: destino preexistente confiável, symlinks/ancestrais/hardlinks recusados, default sem overwrite, staging privado, promoção por arquivo; parcial/cleanup pós-publicação6 e sem rollback que apague saída publicada |
| AC5 | Desenho L67–74, L172–178: intenção externa obrigatória, regeneração/comparação dos bytes **dos dois** artefatos; hash atualizado não legitima tamper; extra/trailer/CRLF não ignorados |
| AC6 | Desenho L76–100, L190–237: oracle de multiconjuntos não vazios/disjuntos, ordem de bindings e multiplicidades; guards antes do deparse, reconhecimento/heap/types/generated/index AM/opclass/family antes do SELECT; lock e recheck, GUCs/preflight/ACK/savepoints/missing antes-depois. Custom/unknown/extra-policy não executa leitura protegida/função; trace/contador privado testa essa recusa |
| AC7 | Desenho L102–115, L250–295: pré-validar tudo/URIs, clientes independentes, FIFO/concurrency/budgets; deadline/cancel param fila/ativos e aguardam cleanup; resultado completo misto não é6, não iniciado não é completed |
| AC8 | Desenho L199–207, L239–248, L276: observação de índice sem deparse/handlers; partial/expression/custom pode ser observado, nunca executado pelo probe; relevância estrutural/leading não é medição de benefício nem CREATE automático |
| AC9/10 | Desenho L182–188, L234–295, L297–334; ADR0012 L41–55: relatórios minimizados, precedências e end/socket/timers; provas próprias source/FS/PG/tgz, QA após freeze, native1/emitter2/exatos4 e negativos preservados |

Limites residuais aceitos como explícitos no desenho, não como garantias:
diretório local sem escritor hostil concorrente (sem CAS/openat/atomicidade do par),
sem DDL/admin concorrente (lock não congela policies/roles/builtins), oracle stale
leva4 e LIMIT101 não é hard cap de bytes TEXT recebidos pelo driver. Sem alegar
sandbox SQL, autenticação/membership, isolamento de writes ou performance universal.

ADR0012/desenho019 permanecem read-only nesta frente SM/PO/Dev. Não alterar sua
spec para autoaprovar implementação; divergência real volta ao coordenador com
finding/path/impacto. Root018/ADR0011 e seus gates permanecem fora desta revisão.

## File List / allowlist exata congelada para Dev

**Alteração efetiva nesta preparação — único path autorizado:**

- `docs/stories/019-cli-expansion-x01.md` — novo Draft.

Os paths abaixo são relativos **exclusivamente** ao WT absoluto
`/workspace/operator/.local/share/opencode/worktree/a98b0a/x01-cli`; toda escrita futura
deve usar esse prefixo absoluto. A lista é fechada, não glob nem obrigação de
alterar todos os arquivos. Só entra em vigor para Dev após transição/despacho do
coordenador; esta revisão escreveu somente a story.

**Produto CLI — existentes, delta mínimo conforme desenho019 §7:**

- `packages/tenancy/src/cli/argv.ts`
- `packages/tenancy/src/cli/index.ts`
- `packages/tenancy/src/cli/output.ts`
- `packages/tenancy/src/cli/doctor.ts`
- `packages/tenancy/src/cli/catalog.ts`
- `packages/tenancy/src/cli/main.ts`

**Produto CLI — novos módulos privados permitidos, sem export novo de pacote:**

- `packages/tenancy/src/cli/artifacts.ts`
- `packages/tenancy/src/cli/artifact-files.ts`
- `packages/tenancy/src/cli/probe.ts`
- `packages/tenancy/src/cli/batch.ts`
- `packages/tenancy/src/cli/indexes.ts`
- `packages/tenancy/src/cli/session.ts`

**Testes/integração — paths exatos:**

- `packages/tenancy/tests/cli-contract.test.ts` — evolução de comandos/help somente;
  preservar snapshots/asserções antigas V1/V2, inclusive single read-only≠6.
- `packages/tenancy/tests/doctor.integration.ts` — ampliação pontual pelo coordenador
  após finding X01-REC1-01: separar os dois erros de input `init`/`check` reconhecidos
  em asserts schema3/details fechados; validators V1/V2 e desconhecidos preservados.
- `packages/tenancy/tests/cli-x01.test.ts` — novo, units/FS/contratos.
- `packages/tenancy/tests/cli-x01.integration.ts` — novo, PG/processos.
- `packages/tenancy/tests/installed-consumer.integration.ts` — casos/assertivas
  independentes X01 no relatório instalado, sem apagar negativos/oráculos históricos.
- `packages/tenancy/tests/support/installed-consumer.ts` — extensão de casos/facts/
  projeção/report e cópia materializada das novas fixtures/entrypoints CLI, usando
  o mesmo tgz; **não** recapturar templateFreeze017/TEMPLATE_* ou outros hashes antigos,
  alterar templates consumidores ou relaxar pack/lease/receipt/autoridade.
- `packages/tenancy/tests/support/cli-x01-installed.ts` — novo helper privado
  opcional de casos instalados; deve ser incluído nos imports/cópia do runner se usado.
- `packages/tenancy/tests/package-content.test.ts` — extensão pontual autorizada
  pelo coordenador no fan-in: `fullReportFixture()` e mutantes correlatos devem
  representar os novos CaseIds/facts exigidos pelo validator independente. Motivo:
  a fixture positiva ainda continha apenas12 casos legados; manter todas as
  asserções históricas e negativos, sem relaxar o validator ou recapturar hashes.
  Writer exclusivo: frente instalado; não alterar tooling/configs/autoridade.
- `packages/tenancy/tests/support/cli-x01-fixture-cases.ts` — novo enum/SQL fechado/
  oracle independente de contraprovas, sem imports do renderer/produto.
- `packages/tenancy/tests/support/postgres-harness.ts` — apenas capabilities privadas
  fechadas X01 sobre recursos novos owned, incluindo contador/trace hostil e índices;
  preservar guards, identidade/ownership e setup/oráculos antigos.
- `packages/tenancy/tests/support/doctor-fixture-cases.ts`
- `packages/tenancy/tests/support/context-fixture-cases.ts`
- `packages/tenancy/tests/support/rls-fixture.ts`
- `packages/tenancy/tests/support/context-fixture.ts`

Os quatro supports existentes acima só admitem integração de variantes fechadas
X01/observação de lifecycle necessária aos testes. Não alterar baselines SQL/
capturas/contextos runtime existentes, nem expor SQL/DSN/identificador/callback
administrativo genérico. Helpers host já têm callbacks runtime restritos: não
transformá-los em canal admin. Resto do harness é consumido read-only.

**Fixtures próprias novas — somente dados sintéticos, permissões privadas quando
materializadas como ProbePlan, nenhuma credencial/endpoint estático:**

- `packages/tenancy/tests/fixtures/cli-x01-inventory-v1.json`
- `packages/tenancy/tests/fixtures/cli-x01-inventory-v2.json`
- `packages/tenancy/tests/fixtures/cli-x01-probe-v1.json`
- `packages/tenancy/tests/fixtures/cli-x01-probe-v2.json`
- `packages/tenancy/tests/fixtures/cli-x01-batch.json`
- `packages/tenancy/tests/fixtures/cli-x01-v1.sql` — golden independente do renderer.
- `packages/tenancy/tests/fixtures/cli-x01-v2.sql` — golden independente do renderer.
- `packages/tenancy/tests/fixtures/cli-x01-fixture.sql` — provisioning fechado privado,
  executado só pelo harness owned; nunca SQL aceito pelo produto/probe.

Casos combinatórios/faults podem ser dados em memória nos testes autorizados;
não criar diretórios/files adicionais de produto por conveniência.

**Scripts existentes — somente wiring de discover/import/cópia/seleção X01:**

- `packages/tenancy/scripts/run-tests.mjs` — uma chave de lane `cli-x01` apontando
  ao novo entrypoint; preservar recibos/lease/supervisão e seleção de lanes existentes.
- `packages/tenancy/scripts/run-consumer.mjs` — somente inclusão/import dos novos
  entrypoints de teste quando necessária; sem novo bootstrap/supervisor ou alteração
  de autoridade/receipts/guards/pack. `run-example.mjs` já delega ao runner comum
  (L1–7): consumir read-only, sem mudança necessária.

`compile-checked.mjs`, `type-diagnostics.mjs` e configs são read-only: descoberta
TS/emissão existente já cobre módulos novos; fixtures são lidas/copied pelo suporte
de teste autorizado, não inseridas como outputs falsos do compilador.

**Documentação/evidência própria:**

- `docs/implementation/019-cli-expansion-x01.md` — Dev registra comportamento,
  casos/runners, limitações, deltas e handoff de freeze; não anuncia QA PASS.
- `docs/implementation/evidence/019-cli-expansion-x01.json` — registro019 próprio,
  sem copiar segredos/probe plans nem reescrever evidência histórica.

Story é writer SM/PO/coordenador; futura QA escreve
`docs/qa/019-cli-expansion-x01-review.md` e
`docs/qa/evidence/019-cli-expansion-x01.json`, não Dev. ADR0012/desenho019 são
read-only. Docs públicas compartilhadas (README, contrato CLI, arquitetura,
segurança, compatibilidade) ficam com o coordenador para reconciliação CLI após
freeze, fora da allowlist Dev, evitando conflito com018.

Fora da allowlist: qualquer outro path, root/drizzle/nest,018/ADR0011/copyright,
manifests/lock/configs rigorosas/pins, website, capturas/hashes históricos,
artefatos compartilhados produzidos fora do pipeline e árvores parent/consumidor externo.
Necessidade nova comprovada volta ao coordenador com path/impacto exatos, não
licença ampla de refactor. Ledger é escrita exclusiva do principal.

## CodeRabbit Integration

Não executado nesta preparação. Revisão automatizada remota não está autorizada;
não instituir novo gate cosmético nem prometer integração ausente. Qualidade prevista:
Architect no desenho CLI/segurança, Dev na implementação e QA independente no
freeze, com foco em filesystem, SQL read-only, oracle, privacidade e lifecycle.

## Registro da preparação e continuação de prontidão

- Memória consultada: **sim** — resumo do coordenador, briefing/handoffs e query
  focal X01/CLI. Reaproveitados baseline015–017 e limites ADR0010; handoff antigo de
  outra frente não foi reivindicado, e sessões paralelas ativas não foram retomadas.
- Execução1 SM/PO: leitura/grep do baseline e redação deste Draft. Nenhum
  gate/compiler/npm/DB/HTTP/recurso externo, subagente, commit ou publicação.
- Duas buscas de paths auxiliares inexistentes foram falhas próprias de localização,
  resolvidas por leitura dos paths do framework no parent; `RTK.md` não foi localizado
  no path referenciado. Não são findings do produto nem motivo para repetir testes.
- Marco inicial: **GO_FOR_DESIGN_ONLY**, agora histórico, não prontidão atual.
- Execução2 SM/PO, continuação autorizada **porque os dois finais Architect ficaram
  disponíveis**: hashes/leitura integral, reconciliação AC1–10, allowlist exata e
  matriz de validação congeladas. Não repetiu preparação/investigação histórica nem
  gates; nenhum produto/compiler/npm/DB/HTTP/recurso externo foi executado.
- Dois patches recusados por contexto inválido foram **falhas próprias de edição**;
  corrigidos sem repetir teste ou desenho. Não são findings do produto/retrabalho
  de prompt; nenhuma delegação ou nova execução de agente foi aberta.
- Prontidão atual: **GO_IMPLEMENTATION_AFTER_COORDINATOR_TRANSITION**, sem
  transição de Draft ou aprovação QA. Apenas esta story foi escrita na continuação;
  ADR/desenho, parent/consumidor externo e ledger intocados.
- Memória reaproveitada na continuação: **sim**, contexto desta mesma sessão,
  baseline/ADR0010 e guards013/014; nenhuma reconsulta histórica redundante.
- Docs externas: nenhuma chamada nova nesta revisão documental. Reaproveitada
  proveniência do Architect (§8): Node26.13.0, pg8.23.1 e PostgreSQL18 (runtime18.6),
  com URLs/versionamento e limites; consulta não equivale a teste. Drizzle/Nest
  não têm API nova neste recorte; a implementação respeita as consultas válidas
  e grounded-docs para qualquer necessidade externa adicional.
