# Candidato local experimental — 014

Validado em **06/11/2026**, sem commit, push, PR ou publicação.
[QA independente final](../qa/014-cli-final-validation.md), JSON SHA256
`c44870e1fc3be483d4bb6ce9b7cdd3bbcb44fd27a91333ebc1f2faa2077fa788`.
Este é o status deste candidato014; os relatórios anteriores continuam snapshots históricos.

**Evoluções posteriores:** [X01/019](019-cli-expansion-delivery.md) tem artefato e
QA próprios. A [correção020 de typings](020-types-patch-delivery.md), autorizada
pelo ADR0013, recebeu QA R2 PASS local PATCHED/CLEAN e exige opt-in explícito após
install/ci. O novo artefato020 não reclassifica os exits/digests históricos deste guia.

**Complemento posterior:** a [QA externa017r2](../qa/017-external-postgres-validation-r2.md)
validou16/16 casos,18 oracles e quatro faults instalados de segundo/último setter
no mesmo tgz. O [fechamento conjunto](../qa/001-015-017-closure-review.md) compilou
literalmente o snippet TS do README: zero locais/inesperados, native1/exatos quatro
TS2420 admitidos. Não altera os resultados/digest da QA014 nem é TSC strict PASS.

## Artefato instalável

- Pacote privado: `@rls-drizzle/tenancy-internal@0.0.0`, `UNLICENSED`.
- [Tarball preservado](../qa/evidence/014-cli-final-consumerResources-014-run-6ke6Qr-rls-drizzle-tenancy-internal-0.0.0.tgz).
- SHA256: `08d00b5ad3a87d2e36f14ab374677f21dd169f1233849e60cec41536d0efecf2`.
- 54322 bytes,59 membros (58 outputs+manifest), sem maps, bin0755.
- Exports: root, `/drizzle`, `/nest`, `/cli`; bin `tenancy-internal`.
- O exemplo usou a mesma identidade/proof, sem rebuild ou repack entre lanes.
  Inputs `23ac8295…381fb9`, buildReceipt `c5beaafe…7b3628`,
  PackAuthority `416f39d8…804db1a`; valores completos no JSON da QA.

Para instalação local em consumidor deliberadamente escolhido, usar `npm install
--save-exact --engine-strict /caminho/absoluto/para/o.tgz`. Esse comando é orientação,
não uma instalação adicional executada nesta reconciliação. Não instalar os
placeholders `__014_TGZ_ABSOLUTE_PATH__` dos manifests no checkout. Reproduzir o
ambiente testado e a admissão de tipos abaixo; não prometer compilação estrita limpa.

## Ambiente e resultados

Node26.13.0/npm11.20.0/TypeScript7.0.2, Nest12.3.3, Drizzle1.0.0-rc.5 exato,
pg/@types/pg8.23.1, PostgreSQL18.6 linux/arm64 na imagem identificada na QA.
`mysql2@3.24.6` é devDependency do desenvolvimento e das fixtures Nest/exemplo,
para declarations transitivas: não é driver runtime/MySQL suportado pela biblioteca.

| Verificação | Resultado |
| --- | --- |
| Focal / suíte |69/69 e988/988; sem skips/cancelled/todo |
| Lint / build |0/0;58 outputs |
| Core instalado |Install/ci/types/build/import/optional closure0 |
| Nest / exemplo |Install/ci0; quatro TS2420 exatos admitidos;23+11 negativos removed/repaired preservados |
| Runtime instalado |Consumer45+exemplo43=88/88 PASS |
| Workers |READY/probes/STOP/CLOSED reais, native0/sem forced termination |
| CLI |12 casos por lane; K-CANCEL SIGINT após startup real/native5/CANCELLED |
| Supply chain |Quatro grafos distintos auditados, exits0/zero vulnerabilidades reportadas |
| Cleanup |10 containers e10 networks ausentes; processos/grupos/transient/control/lease encerrados |

Os casos instalados incluem autenticação demo/membership/canonicidade/spoofing,
SELECT/relações/raw/rollback/reuse/concorrência/timeout,20 casos HTTP, oracles
independentes antes/depois e contexto tipado (17 cenários+9 HTTP por lane).
O witness de cancelamento da CLI é um endpoint TCP inerte privado: comprova
startup/handlers antes do sinal, não autenticação ou execução SQL nesse caso.

## Tipos e limites de aprovação

[ADR0010](../decisions/0010-mysql2-and-undefined-type-admission.md): G3/G5 aceitam
somente CLEAN/native0 ou quatro TS2420 upstream exatos/native1; emissão condicionada
preserva native2. Nesta execução houve **EXACT_FOUR_WAIVER**, não TSC/G5 strict PASS.
`strict:true`, `exactOptionalPropertyTypes:true`, `skipLibCheck:false` e todos os
negativos foram mantidos. Os três TS2307 desapareceram após mysql2.

Pendências sem bloqueio operacional, conforme direção humana registrada no ADR:

- Nome/licença de release, LIC014/LTR014/textos/proveniência jurídica; sem legalPASS.
- Na QA014, snippets inline não foram compilados separadamente. A QA conjunta
  posterior validou o fence TS literal, sem executar demo/SQL ilustrativo; o source
  do exemplo tem evidência própria de compilação/runtime, não a mesma garantia.
- README do template `examples/nest-http/` preservado como snapshot hash-pinned
  pelo copier. Seus rótulos antigos não revogam a QA atual. Este guia e o README
  raiz são a orientação vigente; não alterar o template e fabricar proveniência.
- TAR ainda sem README próprio de publicação. Não autoriza publicação.
- Segundo/último setter instalado não foi coberto pela rodada014, mas foi suprido
  pela QA externa017r2 acima. Outros runtimes/PG/OS/
  arquiteturas/PgBouncer, TLS e formatos não testados não são presumidos suportados.
- Sem sandbox SQL, bypass implícito, revogação de handles, retry/rollback garantido
  de COMMIT incerto, benchmark ou promessa de cancelar SQL por HTTP.

## Execuções desta continuidade e reaproveitamento

| Execução | Motivo e resultado |
| --- | --- |
| QA READY `19072cf8` |Finding corrigido:60focal/979suite/READY real; novo problema de drain |
| Diagnóstico `2cca30f3` |Finding:uma reprodução bounded; sete corpos passam, latch antiga/end2 comprovados |
| Dev drain `98f2482f` |Finding:helper real com barreira atual/endonce; sem gates autorais |
| QA drain `98e5e350` |Código novo:64focal/983suite/worker+HTTP+CLOSED0; cancelamento enviado cedo |
| Dev CLI `cf0f620d` |Finding:readiness antesSIGINT, cinco checks e drift force-off; sem gates autorais |
| QA CLI `c2aee0c0` |Código novo:68/69focal; novo witness passa, literal R05 positivo antigo falha |
| Principal R05 |Finding:uma entrada inventory-v1 adicionada à fixture; sem asserts alterados/gates autorais |
| QA final `c44870e1` |Finding R05 corrigido:69focal/988suite/88casos instalados+exemplo/cleanup completo |
| Reconciliação documental |Reaproveita c44870e1; sem novos gates/build/pack/install/DB/audit |

Duas falhas próprias de match estático no diagnóstico e uma de ordem de hunks
na autoria CLI não repetiram produto. Retrabalho de prompt nesta continuidade:0.
Histórico anterior completo em `.aiox/integrated-execution.json` e nas QAs vinculadas.
Não reutilizar sidecars de snapshots antigos como autoridade de nova execução.

Retenções deliberadas:89 arquivos nos dois `retained/` identificados no JSON,
tgz/locks/proofs/raw, outputs67 de teste e58 de build e receipts originais. Nenhum
cleanup global de recursos desconhecidos foi alegado. Apenas documentos mudaram
depois da QA; os resultados continuam vinculados ao freeze c44870e1, não são novos
gates nem prova automática de futuros inputs. Memória consultada: sim.
