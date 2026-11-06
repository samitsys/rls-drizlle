# 017 — Autoria de integração/contexto

Data: 05/11/2026. Owner I/@dev. **AUTHORED_PENDING_QA — entrega parcial, não aprovada.**
Story017 permanece sob controle exclusivo do coordenador. Nenhum gate, build,
typecheck, test, pack, install, PostgreSQL ou runtime foi executado nesta autoria.

## Impeditivo concreto identificado cedo — reconciliação014

**I017-B02 / BLOCKED antes de pack/G5:** na inspeção estática desta worktree,
`packages/tenancy/.checked-test-receipt.json` estava ausente. O único receipt
encontrado, `.checked-build-receipt.json`, traz inputs absolutos da árvore de origem
`/Users/satanare/dev/rls-drizzle`, não um freeze015–017 desta worktree. O wrapper
`runInstalledLane` exige `verifyReceipt(packageRoot,'test')` e `'build'` antes de
LaunchProof/pack/runtime; portanto esses arquivos não autorizam executar o candidato
atual. Não foi chamado o verifier nem o compilador para produzir essa observação:
é evidência de presença/proveniência e leitura do guard, não resultado TSC.
**Ação do QA/coordenador:** gerar receipts locais frescos pelo pipeline009 após o
freeze admitido; não copiar, editar, resignar ou aceitar receipt de outra árvore.

**I017-B01 / pré-G5:** `prepareInstalledSandbox`, em
`packages/tenancy/tests/support/installed-consumer.ts`, materializa exclusivamente
os `sourceUtf8` de `docs/implementation/evidence/014-pg-owned-consumer-templates.json`
(SHA-256 fixado `fe84b369c964720c5cafe6746eba38b4308a478c2c5aebcd697dfc7dc705524e`).
O guard exige que o hash de cada arquivo atual seja igual ao `producedSha256`
histórico. Alterar os consumidores017 invalida esse guard **antes de instalar ou
chegar a G5**. Não é diagnóstico TSC, falha upstream aceita ou autorização para
reescrever a evidência014. A correção deve capturar os templates017 atuais por
allowlist/hash independente no freeze, preservando PackAuthority, LaunchProof,
receipts009 e guards de ownership. Nenhum path extra solicitado até demonstrar que
o ajuste nos paths I existentes é insuficiente.

**Remediação B01 autorada:** `templateFreeze017` no suporte fixa cinco SHA-256 de
source/docs atuais. A materialização mantém o hash do archive014 e seus registros
históricos intactos, verifica cada source atual com `regular`/NOFOLLOW, escolhe
somente o delta exato da allowlist e copia os bytes cujo hash foi conferido.
Manifests e tsconfigs continuam iguais ao archive014 (comparação de bytes/hash
feita sem instalar/compilar). O mapa entra no próprio helper emitido, vinculado ao
receipt de teste fresco exigido pelo wrapper. Isso não contorna B02 nem constitui
admissão executada. Nenhuma escrita fora da allowlist foi necessária.

**G5 ainda NÃO EXECUTADO:** o pin RC.5 e o histórico G3 exact7 não provam o resultado
do consumidor instalado. Se o compilador instalado produzir qualquer diagnóstico,
inclusive as sete tuplas upstream, o runner deve registrar `G5_BLOCKED`, não emitir
o consumidor nem iniciar runtime. Sem waiver, driver adicional, shim ou mudança
de flags. Somente QA com tgz admitido, logs e exit nativo decide esse resultado.

## Contradições014 demonstradas por source, não por execução

- Root enum/fixture/report ainda esperavam somente `TenancyError`: a superfície015
  adiciona `defineRlsContext`. Atualização coordenada dos três leitores e fixture;
  root continua sem importar `/drizzle` ou `/nest`.
- `I-SQL` produzia `settingMatched:null` para SELECT/relations/raw, enquanto seu
  próprio oracle exigia `true`. Agora o worker mede o GUC por `observe(tx,t)` na
  mesma transação; não troca o esperado para tolerar ausência de observação.
- Inspector TAR permitia imports root de peers declarados apesar do negativo014
  que recusava Nest no root. A autoria segue transitivamente JS/declarations do
  root e recusa dependência externa não `node:` nessa closure.
- A checagem negativa legada fixa o hash de `contracts.types.ts`. Novos contratos
  são aditivos após as linhas126; os 23 IDs/linhas legados e sua remoção/reparo são
  preservados, com novo hash de source explicitamente congelado.

## Pendências de fan-in

R/D/T em autoria paralela. `setupContext()/oracleContext()` e schema contextual
foram disponibilizados por T durante esta execução; não eram capacidades do
snapshot014. O wiring instalado contextual em autoria não é runtime comprovado.
Capturas doctor, Debian pin/build, templates reconhecidos, CLI schema2 e cleanup
continuam dependentes da coleta/QA próprios. Não se deriva captura do inventário.

## Entrega de autoria — recorte efetivo

- Consumidores/exemplo preservam o app legado e acrescentam app contextual
  separado, profiles fixos por handler, authenticator demo de referências privadas
  e único authorizer canônico com membership correlacionado. Subject-only não tem
  tenant; alias/cross-org/downgrade/vazio são contraprovas da aplicação.
- Root fixture exerce defineRlsContext sem imports de Nest/ORM/driver. Contracts
  TS preservam os 23 negativos anteriores e acrescentam positivos/negativos
  contextuais (inferência de metadata, profiles, arrays readonly, relações, raw,
  prepared, returning, resultado e DI sync/async).
- Wiring `I-CONTEXT` usa imports públicos do mesmo pacote instalado e outro
  cluster owned via setupContext, sem porta SQL/admin nova. Helpers de coerência
  são privados e executados com definição real/inventário e mapa de perfis fixos;
  testes offline têm contraprovas key/type/profile/optional binding.
- Probes autorados com datasets esperados independentes: organizaçãoA/B/TEXT,
  identidade, accounts+subject/relações/raw/prepared/CRUD, metadados frozen/nesting,
  spoof/cross-org, empty deny com eventos acquire contados e optional allow/omit.
  Reuse contém seis observações de PID; LOCAL/ROLLBACK usa um client explicitamente
  adquirido no mesmo PID; erro/discard mede PID diferente. Residual em cada uma
  das quatro keys deve negar callback. Concorrência usa pool max3/barreira causal.
- App Nest contextual usa forContextAsync; probe sync separado e mistura negada.
  HTTP registra nove respostas por caso com dataset exato; perfis não vêm do
  cliente. Pools/apps são encerrados pelo consumidor e pelo drain já existente.
- Oracle contextual antes/depois é chamado somente pelo parent owned. Worker não
  atesta oracle admin: envia false para esses campos e o parent só os substitui
  após sucesso real de oracleContext. Validador independente recusa fatos falsos,
  PID replacement usado como rollback, acquire no empty e downgrade com status200.
- PackAuthority, TAR, LaunchProof, lease009, supervisão e G5 antes de emissão/
  runtime foram preservados. Wrappers run-consumer/run-example não precisaram de
  alteração; exemplo continua recebendo `--artifact` do mesmo candidato admitido.
- README inclui TS inline completo + SQL USING/WITH CHECK correspondente, sem
  auto-auth, tenant falso ou override de budgets. Arquitetura/segurança/CLI/
  compatibilidade e corpus acrescentam estado autorado sem apagar snapshots.

## Lacunas explícitas desta entrega parcial (não autoaprovar)

1. **B02 permanece BLOCKED pré-execução.** Sem receipts frescos/tgz, G5 não foi
   alcançado. Nenhuma conclusão de compilação pode ser tirada do source.
2. Projection/validator CLI aceitam schemaVersion2 e inventory-v2 sem relaxar V1,
   mas `installedCli` ainda agenda somente casos V1. **Faltam casos instalados V2**,
   Debian efetivamente admitido e negativos doctor representativos do novo
   recognizer. Isso não é bloqueio do runtime source015; impede aprovar AC5/017.
3. Os negativos TS contextuais são @ts-expect-error específicos e participam do
   baseline G5, mas **remoção/reparo independente novo ainda não foi autorado**.
   O mecanismo original23 continua real e intacto, sem substituição de protocolo.
4. Falha determinística do segundo/último setter **instalada** não foi acrescentada
   ao worker; depende de composição própria com fault seams autorizados, sem
   importar testes/source internos no consumer ou expor admin SQL genérico.
5. O cleanup verifica ambos os clusters owned, mas o report014 conserva seus
   campos singulares container/network legados. **Identidades contextuais ainda
   não têm campos de relatório próprios**; não confundir bool de cleanup agregado
   com inventário completo de recursos serializado. Auditoria independente deve
   exigir essa proveniência antes de considerar AC8 concluído.
6. Canários novos/contextuais, cobertura completa CRUD protegido, limites/budgets
   e todas as variantes de lifecycle/doctor dependem do fan-in T e de QA, não dos
   exemplos positivos. Nenhum caso synthetic offline é receipt de runtime.

Parada antecipada conforme steering de aceleração: autoria entregue com bloqueio
factual e lacunas delimitadas, sem expandir paths nem promover ACs/story. Nenhum
novo path solicitado; estes pontos não autorizam edição de R/D/T ou pipeline009.

## SHA-256 de source — não hashes de artefato executado

| Arquivo escrito | SHA-256 |
| --- | --- |
| packages/tenancy/tests/support/installed-consumer.ts | a341c3880021002ee61d862910259d42d9105c28d5d693931e6b40f6726819e5 |
| packages/tenancy/tests/package-content.test.ts | 06461a55057665c645b98e2a291538999af9ceeea56d45a9cdbb6b08c4a69309 |
| packages/tenancy/tests/installed-consumer.integration.ts | 01cf4b1ee93a6396c7c7800807f800c05d7479ee0241e5a1b28d2a247411258a |
| fixtures/consumers/core-only/src/main.ts | b8800d6a469ab478db201fb0572dd5e83106002623b6861d930703f5b84f010d |
| fixtures/consumers/nest-esm/src/main.ts | 41a26898c45f44183828d931e2b93bf0efe8771ebd32e636683ff05191461fa0 |
| fixtures/consumers/nest-esm/src/contracts.types.ts | 6a0ab652da5c1ea5b2cd7aef1b93b733bc0b9d30945aaaa83c090809efbb2cef |
| examples/nest-http/src/main.ts | 8a5ea1d708057bd19b9f04284a2d2974f2adcae99929b2d551fe3156402d5372 |
| examples/nest-http/README.md | c5456ddc961df89cb1c64b847d8ea846ba328506e77caf203391f4608b5f5d3a |
| README.md | 207554d5d6abeb8500db979ee415cf9c385f1a8e2d8f808081742dd295090919 |
| docs/architecture.md | 97402d8973d9ebc81cdfbce9d88a04ff1499a49102583ed413743c7332d33cb8 |
| docs/security.md | 14988f7a43c64533ac0e8b6b816bec545f5036b7748849413a348230200fa396 |
| docs/compatibility.md | db12f2617344750aee80f56029ca57bd9cd0f1af7f26bb7d0ebf27a7ec7b5f25 |
| docs/planning/cli-contract.md | 5e326eccb881bbdf1d4c53d61875c8b08448b363be5c1bdd193d72107e03b282 |
| docs/testing/verification-corpus.json | 389592f9ff0ac4c5c4035faa9a4ef1ca8b00adc428f0936325bec190b13476b7 |

Relatório novo: este arquivo (hash externo ao próprio texto). Wrappers preservados:
run-consumer.mjs `2b287d01b70e8617a7a9f1ba4f533b16f030dcc4b5e119453052cc2ce31846a0`;
run-example.mjs `12311a6aa679e9bf12c73485e1a37204f38768bd36e9f40e5c6f68ae0bbc1478`.

## Evidência e execuções

Uma execução de autoria I/017; motivo: GO_PO + despacho explícito. Reaproveitados
ADR0009/desenho015 integrais, stories011–014 e contratos/guards locais. Nenhum
subagente iniciado. Recursos externos criados: nenhum; cleanup não aplicável.
Leituras de RTK/devLoadAlwaysFiles ausentes: falhas próprias de coleta, não findings
do produto. Não há repetição de gate ou PASS histórico transferido.

Dois patches do relatório foram recusados por contexto incorreto, sem alteração
parcial; correção por header existente. **Falha própria de edição**, não finding
do produto ou reexecução de QA. Steering de aceleração foi um requisito novo do
usuário, não retrabalho de prompt.

Comandos futuros, somente QA após freeze combinado: `npm run lint`,
`npm run typecheck` (native1/exact7 quando autorizado, jamais TSC PASS), `npm test`,
`npm run build`, `npm run test:sql`, `npm run test:http`, `npm run test:doctor`,
`npm run test:consumer`, `npm run test:example -- --artifact <tgz-admitido>`.
G4/G5 exigem zero diagnósticos. Mesmo tgz/digest em todas as lanes.

Memória consultada: **sim** — briefing/listagem read-only e busca dirigida sobre
consumidores014; resumo conciliado do coordenador reaproveitado. Nenhum handoff de
outra frente consumido e nenhuma investigação011 reaberta.
