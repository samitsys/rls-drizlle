# QA13 — F10 build/pack e primeira observação instalada G5

**Veredito: BLOCKED — G5 Nest executado, native1/10 diagnósticos reais.**
**QA12-PACK-01: CLOSED_SCOPED_ARTIFACT.** Core-only teve TYPES0/BUILD0/zero diagnósticos;
isso não aprova a integração Nest ou a story017. Nenhum bloqueio cosmético interrompeu
a rodada. Data local05/11/2026; execução06/11/2026 UTC,01:29–01:35.

## Autoridade e gates comuns

Execução somente no snapshot físico
`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/rls-context-qa015-input-gyudg20a`.
Manifesto `qa017-build-pack-fixes-input-manifest.json`, SHA-256
`fe2ec7520f6b3985354a621c49ddd778b73201eb56f61c2d3b32ae551963a14e`.
812 inputs, mesmos paths QA12, três deltas F10 exatos.9807 deps/três symlinks internos
intactos antes/depois; nenhum transitivo omitido. Report F10 lido/arquivado e SHA
`fefc31be6bd627a87e214bc8655788734bfd9490aa1fbfa3e171bfcfa71c01bf`
conferido. Instrumentação QA12 reutilizada; sem origem/handoff/outra frente.

Node explícito `/Users/satanare/.nvm/versions/node/v26.13.0/bin/node`, PATH pinado;
Node26.13.0/npm11.20.0/TS7.0.2/Drizzle1.0.0-rc.5. Grafo comum72 entradas/1189 arquivos,
strict/EOPT/noUncheckedIndexedAccess/noEmitOnError:true, skipLibCheck:false.
Nenhum pin/base flag/dependência alterado pelo QA; somente o delta build autorizado.

| Comando/etapa | Exit | Resultado |
| --- | ---: | --- |
| `node --version` / `npm --version` | 0 / 0 | `v26.13.0` / `11.20.0` |
| `npm run lint` | **0** | Zero warnings |
| `npm run typecheck` | **1** | Nativo1, exatas7 aceitas, zero locais; **não TSC/G3 PASS** |
| `npm test` | **0** | **960/960**, fail/cancelled/skipped/todo0 |
| `npm run build` | **0** | Full1/target1/emitter2/wrapper0,58 arquivos |
| `npm run test:consumer` | **1** | Pack/install/compilers reais; `R014_ENTRY_REJECTED` após report parcial |
| `node packages/tenancy/scripts/clean-output.mjs test` / `build` | 0 / 0 | Após arquivo/revogação próprios |

Pretest67 arquivos e build58: WAIVER_APPLIED, full/target native1 e emitter2,
wrapper0;16 removed+16 repaired native1/oracles esperados em cada preparação.
Não são strictcompile PASS nem os23+11 negativos instalados.
Full suite observada960/pass960, duração56113,740458ms. A bridge tooling F10 passou
em49800,043333ms, incluindo nomaps/bin/freshness/mode/symlink/hardlink/shebang e os
quatro stale-output oracles na config explícita da fixture. Nenhum F9 focal separado;
a bridge normal permaneceu na suíte completa, sem filtros ou repetição.

Receipts gerados legitimamente, arquivados e depois revogados:

| Alvo | Token | SHA-256 |
| --- | --- | --- |
| test | `a8e15200-a642-4b64-b0bd-e8f0a388b582` | `827d0f83ab8247f520a5af427af8fd6c2fbd792af70d4d6c77766b52f72d4217` |
| build | `8c66474e-177a-4a96-b4fe-5f12c16c62cd` | `4b0437ffc41e6705c04c65d89b55ed90a6c9bfede2829dc0938bd1198e1c2b59` |

## QA12-PACK-01 fechado no escopo artefato

Build real58 arquivos, zero maps, bin0755 preparado pelo pipeline **antes** do
receipt; freshness/PackAuthority/inspector originais permaneceram ativos.
PACK ordinal1/PID72558/native0 produziu **59 membros**; inspector admitiu o
CandidateIdentity e o mesmo tgz foi instalado por install+ci nos dois consumidores.
Leitura read-only pelo tar instalado confirmou0755 e ausência de maps. QA não fez
chmod/edição de output/tgz nem mudou guard/classifier/receipt.

**Impacto:** permissão executável do bin tem efeito funcional na invocação do
comando. Source maps eram um contrato de distribuição/metadata; não se demonstrou
por si falha RLS ou runtime causada por maps. Ambos agora conformes. Nenhum critério
cosmético novo foi criado ou usado como razão de parada.

Artefato único admitido:
- `rls-drizzle-tenancy-internal-0.0.0.tgz`,54311 bytes;
- SHA256 `1d389bf499027f498c07674670f2ede54a684c847dc78cef9350d71df816a514`;
- SHA512 `9d851f234788d071d41d885dca5fe5e6109f63b4fb4c85df56d03ae4e515df0ac183f58b048b3d3284fcf9868e4bf45ce13b71bef50259d1113ba034a82ea9f3`;
- SRI `sha512-nYUfI0eI0HHUHYhdyl/l5hCfY7T7TIXfVtA65OUV3wrBg/WLBIs9MoT8+YaOS/Rc4TtxvvUCWdERO6A0qC6p8w==`;
- PackAuthority `817e8661033a1fff7802ff57cba8498832430e2c47827ea219f66d03bdd701dd`;
- content manifest `b86d2ede54c61238c6b23cc7b84f5c8ab30d0a8f47ddf46c3711682afa8bbaa6`;
- runId `a95b14c42a3716406a982bab5a74e864`.

## Processos instalados reais — primeira execução G5

Comando público e ambiente privado reconstruído como QA12, configs/cache/HOME/
TMPDIR próprios canônicos; sem variáveis sensíveis herdadas, sem ajuste de PATH
para contornar falha. Producer executou, em ordem:

| Ordinal | Lane/comando | PID | Native exit |
| ---: | --- | ---: | ---: |
| 1 | library PACK | 72558 | 0 |
| 2 | library AUDIT | 72614 | 0 |
| 3 / 4 | core-only INSTALL / CI, `--engine-strict` | 72617 / 72813 | 0 / 0 |
| 5 / 6 | core-only TYPES / BUILD | 72872 / 72876 | **0 / 0** |
| 7 / 8 | core-only AUDIT / ROOT_SMOKE | 72880 / 72897 | 0 / 0 |
| 9 / 10 | nest-esm INSTALL / CI, `--engine-strict` | 72939 / 73222 | 0 / 0 |
| 11 | nest-esm TYPES | **73284** | **1** |
| 12 | nest-esm AUDIT | 73354 | 0 |

TYPES argv observado, sanitizado pelo runner:
`node <owned>/tsc -p tsconfig.json --noEmit --pretty false --listFiles`.
BUILD core omite `--noEmit`. Pins diretos dos templates: Node26.13.0/npm11.20.0,
TS7.0.2, types/node26.6.6, pg/@types/pg8.23.1, Nest12.3.3 e DrizzleRC.5 exata.
Não houve fallback/waiver G5 ou emissão Nest após seus erros.

Core-only: baseline/build com diagnosticsComplete:true e zero diagnósticos;
root smoke0 com exports/error esperados e nove categorias opcionais ausentes.
Dois casos core são reportados PASS; os **43 restantes NOT_RUN**. Esses fatos
limitados não são suporte geral nem aprovação do report inteiro (finding abaixo).

| Binding real | Core-only | Nest / alias CLI |
| --- | --- | --- |
| lock SHA256 | `6ed2bfa34849f5627a57220238013d8faeb780d5f1cbeac876f2c6fded536093` | `4544f59d79e62f2971e3f3e0d04d4142f31acef07f69c5a4ace2c4129a334b13` |
| npm graph SHA256 | `8467c5af4a0b472cb3b4bf42421eb1bb34d7e45ee6193ebbcbdeff3f367a649e` | `abb4806afb7c2b9b3138635b61b4147974c7f52c2da0972f34ddf4dbee37389d` |
| compiler input graph SHA256 | `221561e6f5f5bc2e297444deb26da35c8cfdd4a4f4788b39bc159c27d65a2bec` | `d0a1522255988d3e5ec6306deae71677bd3c9ce27b7f72d0965f1c060402a49e` |

G5 CLI é alias do ordinal11/Nest, **não uma terceira compilação ou outros dez erros**.
23 legados+11 contextuais removal/repaired não executaram; build Nest, DI/HTTP/SQL/
CLI2 e example não executaram. O tgz é válido para pack, mas a integração G5 bloqueou:
não foi usado para exemplo fora da ordem autorizada. Setter segundo/último instalado
continua lacuna de teste de segurança, não cosmética; sem AC4 total.

## Finding QA13-G5-01 / HIGH — bloqueio funcional de tipagem instalada

**Owner:** I/@dev fixture consumidora + coordenador/compatibilidade de dependências.
**Expected:** G5 Nest native0/zero diagnósticos, flags rigorosos/sem waiver.
**Actual:** ordinal11 native1, closed/signalnull/sem deadline ou truncamento,
diagnosticsComplete:true, **10 diagnósticos:3 TS7016+4 TS2420+3 TS2307**.

Locais relativos ao `node_modules` instalado:

| Código | Path:linha:coluna |
| --- | --- |
| TS7016 | `@nestjs/platform-express/adapters/express-adapter.d.ts:2:21` |
| TS7016 | `@nestjs/platform-express/interfaces/nest-express-application.interface.d.ts:2:30` |
| TS7016 | `@nestjs/platform-express/interfaces/nest-express-body-parser.interface.d.ts:1:30` |
| TS2420 | `drizzle-orm/cockroach-core/policies.d.ts:14:15` |
| TS2420 | `drizzle-orm/cockroach-core/roles.d.ts:7:15` |
| TS2420 | `drizzle-orm/pg-core/policies.d.ts:14:15` |
| TS2420 | `drizzle-orm/pg-core/roles.d.ts:8:15` |
| TS2307 | `drizzle-orm/singlestore/driver.d.ts:8:47` |
| TS2307 | `drizzle-orm/singlestore/driver.d.ts:9:60` |
| TS2307 | `drizzle-orm/singlestore/session.d.ts:9:79` |

Os sete Drizzle foram **agora observados no consumidor**, com mensagens cujos hashes
coincidem exatamente com o record comum desta rodada; não foram presumidos do G3.
G3 os admite somente localmente; **G5 não tem waiver**. Os TS7016 são adicionais;
`fixtures/consumers/nest-esm/package.json:19` não declara `@types/express`.

**Impacto:** erro real de compilação estrita do conjunto instalado, não cosmética,
documentação ou metadata inofensiva. Não demonstra vazamento RLS, mas impede o
contrato TypeScript/Nest autorizado. Não foi ignorado para obter PASS.
**Fix mínimo solicitado, não aplicado:** remediar as declarações Express ausentes
no template autorizado e resolver a incompatibilidade dos declarations Drizzle no
conjunto pinado por decisão/remediação autorizada. Sem driver/mysql2/shim,
skipLibCheck, relaxamento ou waiver G5; mudança futura de pin exige nova decisão.

## Finding QA13-REPORT-01 / MEDIUM — correlação de processos inválida

**Owner:** I/@dev producer de reports instalados.
`tests/support/installed-consumer.ts:1155–1158` incrementa children para todo comando
da lane; `installed-consumer.integration.ts:444–454,617–623` correlaciona só
WORKER/CLI/ROOT_SMOKE. Report core-only apresenta spawned/closed **6**, mas comandos
runtime core contêm somente **1 ROOT_SMOKE**; install/ci/compilers/audit são outros5.
A lane core marcada PASS força a correlação incompatível. O entry emitiu
`R014_ENTRY_REJECTED`; o wrapper selou FAILED/PROCESS_FAILED sobre o report parcial
original BLOCKED_EXPERIMENTAL. Stack exato do assert não é exportado; incompatibilidade
6≠1 é verificável nos mesmos raws e source.

**Impacto:** validade do protocolo/evidência automatizada, não formatação cosmética.
É finding adicional, **não um gate artificial ou a razão de parar antes de G5**;
os dez erros Nest já são o primeiro bloqueio funcional. Não apaga os compilers
core0 ou os dois smoke cases observados, nem promove a lane a QA PASS integral.
**Fix mínimo:** alinhar os contadores do producer à correlação runtime-only existente,
preservando todos os ordinals/commands/G5; não enfraquecer validator ou status.

### Limitação de raws — ressalva não bloqueante adicional

O runner conserva códigos/locais/messageSha256, native exits/argv, hashes de lock/
graphs e saída sanitizada, mas **não o stdout/stderr integral do TSC instalado,
texto das mensagens ou bytes de lock/listFiles** antes de remover transient.
Não é possível entregar esses raws ausentes sem replay proibido. Sete mensagens
foram resolvidas apenas por hash exato contra o record G3 nativo atual, com essa
proveniência explícita; o texto TS7016 não foi inventado. JSONs reais arquivados.
Essa lacuna de observabilidade é ressalva, **não novo motivo de parada**. Recomenda-se
retenção bounded/sanitizada em mudança separadamente autorizada. Nenhum compiler
foi reexecutado para reconstruir log ou escolher versões que passem.

## Cleanup e retenção

Wrapper real registra transientRemoved:true/groupEmpty:true/uncertain:false,
cleanupCodes:[]/fixtureResources:[]. Entry PID/PGID72557 childExit1; units68571
childExit0; sem escalation/deadline/signal. Todos12 comandos serializados closed,
incluindo os dois G5; sem processo ativo restante por paths owned no `ps` final.
Não foram adquiridos os cinco slots PG, Pools/listeners/HTTP instalados; nenhum
Docker probe/prune/kill por regex/adoção de outro recurso.

Raws/candidate identity/authority/tgz/audits/receipts/outputs foram arquivados antes
de revogar receipts próprios e clean-output test/build0. Sem `.checked*`, lease,
dist ou test-dist no snapshot. HOME/cache/config/tmp privados removidos por dev/ino
conhecido. Sandboxes negativos exatos `tenancy-009-negatives-5bxjGx` e
`tenancy-009-negatives-88FB1J` ausentes. Wrapper removeu control/marker/transient e
liberou lease por contrato; nenhuma recuperação manual ou report inventado.
812 inputs/9807 deps/três symlinks e30 reports históricos/controle intactos após.

Retidos explicitamente, **sem runtime authority após revogação**: snapshot;
`/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/rls-context-qa017-qa13-ktr0dthr`
com logs/cópias; `014-run-2szVsb/retained` no mesmo TMP, dev16777233/ino110139751,
com artefato/report reais. Correlacionados por build receipt/authority/identities/
digests; descoberta por diretório nunca serviu como ownership/delete. Root retido,
não adotado/removido pelo QA. Não se afirma zero temporários.

## Motivo e parada

Rodada única F10: integridade/versões; lint/types; npm test completo; build; consumer
público; análise dos mesmos reports/tgz; arquivo/cleanup/integridade. Zero retry,
autofix, subagente, falha própria ou retrabalho de prompt. Sem F9 focal separado,
SQL/HTTP source015, Q7 PG ou capturaQ3. Parada por **G5 Nest real não zero**, não
cosmética. Sem story lifecycle, publicação, G3 PASS/G4 full ou falsa conclusão017.

**Memória consultada: sim** — QA12/F10 e instrumentação existente reaproveitados;
sem handoff consumido ou investigação de outra frente.
