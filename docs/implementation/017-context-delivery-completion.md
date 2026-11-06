# 017 — Complemento de autoria I2

Data: 05/11/2026. Owner I/@dev. **AUTHORED_PENDING_QA**.
Motivo: novo despacho I2 para as lacunas (a/b/c/d) do FINAL I1; não é replay nem
nova rodada de QA. O [relatório I1](017-context-delivery.md) permanece imutável.
Stories, status e registro continuam exclusivos do coordenador.

## Resultado de autoria

| Lacuna I1 / despacho I2 | Entrega |
| --- | --- |
| (a) CLI V2 instalada | Wiring, casos, fatos e validador independente autorados |
| (b) Negativos TS contextuais | Remoção/reparo independentes de todos os 11, sem substituir os 23 legados |
| (c) Recursos contextuais / cleanup | IDs e binding por cluster, checks de proveniência/ausência e contraprovas offline autorados |
| (d) Falha determinística segundo/último setter instalada | Não implementada: exige seam privado de transporte não previsto no contrato atual; razão e mínimo abaixo |

Nenhum resultado de compilação/runtime foi observado. **G5 está por executar**,
não classificado como BLOCKED porque um receipt está ausente. Receipts locais
frescos são preparação esperada do QA após freeze. Se o consumidor realmente
produzir diagnósticos, o runner preserva G5_BLOCKED e não emite/inicia runtime;
G3 exact7/native1 não é waiver do consumidor nem TSC PASS.

## (a) Mesmo bin/tgz, V2 protegido e resultado conservador

`installedCli` conserva a resolução do bin real, verificação de conteúdo/digest,
LaunchProof/PackAuthority e env privado. Acrescenta:

- `K-INVENTORY-V2`: inventário owned de cinco tabelas protected, identidade sem
  tenant, igualdade text/uuid e memberOf em allOf ordenado. Exige schemaVersion2,
  inventory-v2, escopo exato1/5 e zero findings. Validação JSON não é prova RLS.
- `K-CONTEXT-V2`: doctor do mesmo artefato sobre o cluster contextual owned.
  PASS só pode ser produzido por **resultado real** exit0/conformant, schema2,
  checks de catálogo completos e zero findings. Exit4 com unsupported/inconclusive
  é preservado como INCONCLUSIVE; não é FAIL técnico presumido nem aprovação.
  Consequentemente a lane/agregado não pode ficar pronto por esse caso.
- `K-CONTEXT-V2-UNKNOWN`: outro cluster descartável com o case fechado
  `configureContextDoctorCase('shadow-function')`. Comprovação futura de recusa
  de identidade/metadata de função não reconhecida: exit4 e código
  SURFACE_UNSUPPORTED/EVIDENCE_INSUFFICIENT, jamais conformant ou drift inventado.
  Doctor não deve executar a função/policy. Não se fabricou capture/deparse.

Não há SQL/admin API nova, DSN em argv ou target externo. Os JSONs privados de
intenção são copiados por paths fechados, não recebem expected deparse. A lista
protected não é reclassificada shared para esconder a identidade. D2/coleta e QA
decidem quando o positivo pode realmente ser conformant, inclusive Debian/builds
específicos. PASS do negativo unknown não anuncia suporte adicional.

## (b) Dois controles reais, não contagem de protocolo

O source de `contracts.types.ts` permanece byte a byte igual ao freeze I1. Os
23 negativos legados mantêm IDs, posições, comandos e oracle próprios. Depois
deles, com baseline instalado native0/zero diagnósticos, o runner faz dois comandos
adicionais separados, ambos `--noEmit`, strict/EOPT/skipLibCheck:false intactos:
`CONTEXT_NEGATIVE_REMOVED` e `CONTEXT_NEGATIVE_REPAIRED`.

| ID contextual | Linha do statement | Código esperado sem directive |
| --- | ---: | --- |
| identity-no-organization | 193 | TS2339 |
| readonly-subject | 195 | TS2540 |
| readonly-profile | 197 | TS2540 |
| no-native-client | 199 | TS2339 |
| nested-no-access | 201 | TS2554 |
| readonly-accounts | 209 | TS2339 |
| unknown-profile | 213 | TS2322 |
| no-legacy-top-level-options | 215 | TS2353 |
| context-async-arity | 217 | TS2322 |
| context-no-useClass | 219 | TS2322 |
| context-no-useExisting | 221 | TS2379 |

O runner exige exatamente esses IDs/directives/posições no source congelado;
removê-las deve produzir os 11 diagnósticos locais/códigos/locais esperados e
native1. No reparo, statements são substituídos por `void 0;` e as directives
mantidas: deve ocorrer TS2578 em cada linha anterior, também native1. As 23
directives legadas continuam ativas em ambos os comandos contextuais.

As evidências contextuais ficam no nó `negatives.contextual`, com baseline,
processos/ordinals próprios, source hash esperado/restaurado e diagnósticos
completos. Finalmente o source original é restaurado e conferido por SHA-256,
inclusive em falha. Build instalado só vem depois desses controles. O validador
independente exige os dois processos, native exits, códigos/linhas e hash; não
permite emprestar os comandos dos 23 negativos para os 11 novos.

Esses códigos são **expectativas autoradas para teste futuro**, não output de TSC
capturado. Divergência real deve ser analisada pelo QA, nunca ocultada ou dispensada.

## (c) Proveniência de todos os clusters da lane

`cleanup.fixtureResources` descreve os slots separados `legacy`, `context`,
`cli-drift`, `cli-unsupported` e `cli-context-unknown`, quando criados. Cada entrada
tem run ID público da fixture, binding SHA-256 da invocação, IDs observados
container/network, oracleVerified, ownershipChecked e ausência observada por
recurso. O run ID público de dados não é o segredo privado dos labels de ownership.

Autoridade de remoção continua exclusivamente no `PostgresFixture.cleanup()`;
os fatos serializados nunca selecionam target nem autorizam deletes. Só depois
de cleanup bem-sucedido e verificação explícita dos flags de ausência do helper
são marcados ownershipChecked/ausência observada. Caminhos incompletos mantêm
not-observed, IDs parciais e resultado não pronto; nenhum boolean agregado substitui
os IDs. O validador correlaciona binding, slots/run IDs únicos, container/network
IDs únicos e os campos legados singulares com o slot legacy. Uma entrega pronta
exige os cinco slots com oracle/ownership/ausência observados.

O report mantém schemaVersion1 do runner com extensão local de fields validada
nos três paths I; não reescreve o contrato/evidência014 histórico nem pretende
reutilizar um receipt antigo. Os wrappers já preservam cleanup por spread e não
precisaram de alteração. A CLI mantém schemaVersion1/V1 e2/V2 próprios.

## (d) Impedimento concreto e menor contrato necessário

Fontes lidas, sem execução:

- `src/drizzle/contracts.ts`: ContextDatabaseOptions só admite pool/relations/
  context/authorizer; callback é posterior ao setup. Não existe hook público para
  a fronteira entre setters.
- `src/drizzle/executor.ts`, case `set-tenant`: percorre o plano capturado e aguarda
  cada `client.query('SELECT pg_catalog.set_config($1, $2, true) AS tenant_context',
  [...])`, conferindo ACK. Chaves/valores inválidos são rejeitados antes de acquire;
  falsificar um deles não injeta uma falha real no segundo/último setter.
- `tests/support/postgres-harness.ts`: setupContext/oracleContext,
  configureContextDoctorCase e captureContextCatalog são APIs fechadas de setup/
  diagnóstico; não armam um fault de transporte em um setter específico.
- `tests/support/pg-owned-transaction-fault.ts`: entrypoint privado importa
  `../../src/...` e cobre cenários lifecycle root/savepoint/COMMIT, não um helper
  instalado de nth setter. Importá-lo no consumidor violaria imports públicos.

Usar sleep, encerrar o pool em corrida, trocar retorno de query/ACK ou monkey-patch
de driver/ORM não demonstra deterministicamente que setters anteriores foram
confirmados e que o callback nunca iniciou. Não foi criado um falso teste verde.

**Mínimo para uma próxima autoria explicitamente atribuída:** helper privado de
transporte owned, por exemplo `tests/support/context-setter-fault.ts` (fora da
allowlist I atual), sem export npm e sem alteração de runtime015. API fechada
recebe somente a fixture já possuída e posição `second|last` do perfil fixo
accounts_subject; o próprio helper obtém o endpoint da fixture, cria proxy loopback
efêmero e fornece o endpoint runtime privado ao consumidor instalado. Sem DSN/
SQL/PoolConfig/target arbitrários. Não importar esse helper no consumidor.

O helper precisa distinguir protocolo público pg e seus responses: aguardar ACK
real dos setters anteriores, interromper transporte antes do setter-alvo ser
encaminhado/confirmado, registrar posição/ACKs/error observado e encerramento de
todos os sockets/listeners/clients na mesma execução. O worker instalado usa só
APIs públicas da biblioteca/pg, registra zero work e descarte; parent aplica
oracle owned independente e cleanup verificado. Unknown rollback/transport nunca
vira prova de limpeza LOCAL. Esse contrato requer owner/path e revisão do seam;
**não está implementado nem observado neste I2**, nem é nova feature pública.

## Testes de contrato autorados, não executados

`package-content.test.ts` acrescenta contraprovas sintéticas offline para:
recursos contextuais ausentes/IDs duplicados/binding alheio/ownership ou ausência
falsos; negativos contextuais omitidos, source restaurado incorreto, ordinal
emprestado, diagnóstico deslocado ou native0 indevido; CLI2 com schema1/check V1,
unknown promovido a conformant e tentativa de aprovar a lane com positivo
INCONCLUSIVE. Synthetic DATA não é capture/runtime receipt.

## Freeze de arquivos e execução

Arquivos escritos I2: suporte instalado, integration validator, package-content,
`docs/security.md`, `docs/planning/cli-contract.md`, corpus e este relatório.
Os cinco templates do mapa templateFreeze017 foram recalculados por leitura/hash
de bytes atuais e continuam iguais aos valores I1; nenhum manifest/config/lock,
source R/D/T, helper de dados, registro ou story foi escrito. B01 permanece
remediado por source delta congelado, sem editar archive014.

Uma execução de autoria I2, motivo novo e escopo original017. Zero subagentes,
gates/build/typecheck/test/pack/install/PG/runtime. Nenhum recurso de teste criado;
cleanup não aplicável nesta autoria. Uma chamada de ferramenta sem payload sofreu
timeout/interrupção; retomada da autoria, sem replay de gate. Uma busca inicial
por nome inexistente de helper foi corrigida por glob: falha própria de coleta,
não finding do produto. Não foi esperado/pollado T2/data/QA.

### SHA-256 de source/docs (não artefato instalado)

| Arquivo escrito I2 | SHA-256 |
| --- | --- |
| packages/tenancy/tests/support/installed-consumer.ts | e3e6b8fa6be10e2d7a6444fa0b7ddd4bb25a71de3c47c2ba14aa4ccb29330146 |
| packages/tenancy/tests/installed-consumer.integration.ts | 4fc0d007b9de198e5bab192a445aea858328a48ef0c90c179e8ced6dac1e02be |
| packages/tenancy/tests/package-content.test.ts | 07b207de66512cccc481b0a6433b30df7bdd8b11da4d4ce192e2f556aff4fa1a |
| docs/security.md | fcd05e38ca3fe10fc5d2137a70cfd48e8b617e5e180662dd295da149bc54e80e |
| docs/planning/cli-contract.md | 3fb3fda485228cf06164a61a369a50514c01fe779f7422dd64ef5acaef95e09e |
| docs/testing/verification-corpus.json | cf12cde4d0f027b27ab12fcc1314641ee330b54317342cfa60839ac0b6e9a977 |

Templates preservados, bytes atuais recalculados:

| Path | SHA-256 |
| --- | --- |
| fixtures/consumers/core-only/src/main.ts | b8800d6a469ab478db201fb0572dd5e83106002623b6861d930703f5b84f010d |
| fixtures/consumers/nest-esm/src/main.ts | 41a26898c45f44183828d931e2b93bf0efe8771ebd32e636683ff05191461fa0 |
| fixtures/consumers/nest-esm/src/contracts.types.ts | 6a0ab652da5c1ea5b2cd7aef1b93b733bc0b9d30945aaaa83c090809efbb2cef |
| examples/nest-http/src/main.ts | 8a5ea1d708057bd19b9f04284a2d2974f2adcae99929b2d551fe3156402d5372 |
| examples/nest-http/README.md | c5456ddc961df89cb1c64b847d8ea846ba328506e77caf203391f4608b5f5d3a |

O hash deste relatório será informado externamente ao próprio texto.

QA futuro, depois de freeze/receipts frescos: comandos já definidos na017,
incluindo `npm run test:consumer` e `npm run test:example -- --artifact <tgz>` com
o mesmo digest e native0/zero diagnósticos G5 antes de emissão/runtime. Nenhuma
autoaprovação, release, push ou promoção de story.

Memória consultada: **sim** — reuso do briefing/contexto I1 e busca dirigida de
consumidor017, sem consumir handoff de outra frente ou reabrir investigação011.
