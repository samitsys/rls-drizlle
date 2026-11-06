# 017 — F9: perfil Darwin do bootstrap e diagnóstico fechado

Estado: **AUTHORED_PENDING_QA**. Owner I/@dev. Data local:05/11/2026.
Uma autoria pontual por QA11-BOOTSTRAP-01/HIGH e diagnóstico focal B1 fornecido
pelo coordenador no despacho. Sem subagentes, gates, testes ou probes executados.

## Evidência e duas questões sucessivas

- Lido integralmente `docs/qa/017-context-entry-environment-review.md`, SHA-256
  `f1a44c559468f800b42b87421cfb758a8d64c05368ea8572a16b9a55f23fde6c`.
- Relatório F8 reaproveitado sem edição:
  `docs/implementation/017-context-entry-environment-fix.md`, SHA-256
  `d6745c6a3c6b644a2063f291ab80e9f64fbc04c8a03b11642c5b09e2f0064243`.

QA11 observou960 testes/959 PASS/1 FAIL: a primeira baseline recebeu child status42,
não0. O assert usava somente stderr e perdia os eventos fechados em stdout. QA11
não identificou qual predicado falhou; build/consumer/G5 não executaram.

B1, **observação do coordenador informada no despacho, não reexecutada aqui**:
Node26.13.0 absoluto com env exato de seis chaves retornou sete, acrescentando
`__CF_USER_TEXT_ENCODING`. Metadata probe terminou exit0/signalnull/stderr vazio,
darwin/UID501, valor `0x1F5:0x0:0x47`. Nenhum produto/artifact/TS foi importado.
Isso demonstra o conflito OS/Node versus allowlist6, não execução do produto.
As duas questões tratadas são (1) contrato de chaves incompatível com startup
nativo; (2) perda de stdout que ocultava a rejeição. Core/doctor não foram alterados.

## Patch limitado

| Fronteira | Autoria F9 |
| --- | --- |
| Parent depois do wrapper | Continua com seis chaves; wrapper intocado e descartando extras. |
| Child após startup Darwin | Entry admite somente as seis anteriores mais a chave nativa exata. Sem wildcard ou allowlist genérica de env. |
| Valor nativo | Exige plataforma `darwin`, UID inteiro seguro não negativo e bytes exatos `0x${UID.toString(16).toUpperCase()}:0x0:0x47`. UID vem de `process.getuid()`, não501 universal nem valor herdado usado como expected. |
| Locale e demais guards | LANG=C/LC_ALL=C/TZ=UTC, runtime version/realpath, PATH e HOME/TMPDIR físicos/UID permanecem. Configs/credenciais/tenant/env arbitrário continuam proibidos. |
| Perfil não observado | Ausência da chave, outro encoding/região/representação ou plataforma diferente falham fechados. É limite do harness privado host-específico, não declaração de suporte da biblioteca. |
| Diagnóstico do teste | Projeta stdout em eventos reconhecidos, markerMatched e nomes de chaves aprovadas/contagem de extras **antes** do assert status0; stderr vira classificação finita. Não despeja env, valor CF, texto arbitrário de stderr/import ou segredos. |

`isInstalledDarwinTextEncoding` é um predicado puro privado exportado pelo módulo
de testes, para contraprovas de plataforma/UID/bytes. Não é parâmetro/override do
entry: o guard incondicional usa exclusivamente platform/UID/env reais do processo,
antes de parseEntry. A exceção não autoriza lane, proof, receipt, G5 ou tenant.
Não se afirma distinguir a origem de dois valores byte-a-byte idênticos; a
aceitação é do perfil restrito derivado independentemente do input recebido.

Mensagem pública continua fechada `R014_REPORT_REJECTED`. No probe privado, só esse
erro produz rejected/exit42; exceção inesperada produz runtime-failed/código seguro
e exit43. Import permanece fora do catch de guard. Diagnóstico distingue
GUARD_REJECTED, IMPORT_FAILED, RUNTIME_FAILED, RUNTIME_SIGNAL e SPAWN_OR_TIMEOUT;
stdout malformado é INVALID, sem ser apresentado como rejeição válida.

## Regressão autorada — expectativas não executadas

- Baselines direta/npm real consumer/example e entry real emitido permanecem
  positivas e exigindo status0. Parent continua exigindo seis chaves; child exige
  sete. Não se aceitou42, não se pulou baseline nem se fabricou proof/receipt.
- Novos negativos do guard real: UID diferente, padding/case de bytes, encoding
  e região divergentes, slot ausente/extra, newline/DEL/espaço, valor vazio, chave
  ausente e variável com sufixo extra. Cada valor adverso é comprovadamente distinto
  da baseline e aplicado **após startup/import** pelo probe, sem normalização do OS
  tornar o negativo positivo. Esses argumentos existem só na fixture de teste.
- Predicado real tem baseline Darwin/current UID e contraprovas linux/win32/freebsd/
  aix. Isso testa classificação pura, não execução da biblioteca nessas plataformas.
- Todos28 negativos F7 e contraprovas F8 preservados. Node copy continua exigindo
  entered, mesma versão, realpath diferente, exit42 exato e ausência de signal;
  crash/import/spawn error não aprova negativo.
- Ownership/dev/ino/marker, deadlines, bounded buffers, PGIDs/streams e veto de
  delete incerto permanecem. Nenhum recurso foi criado nesta autoria; não há
  cleanup runtime novo a alegar. Primary/cleanup por presença não foi alterado.

## Hashes e allowlist

| Path realmente escrito | SHA-256 antes F9 | SHA-256 depois F9 |
| --- | --- | --- |
| packages/tenancy/tests/installed-consumer.integration.ts | ca33dbd351f8b55e40e7701c7dff9d188bdef0b2180c7a88a397198eeb2cb23a | 53837be0d2e5c1acb53644fb526690784925ca678a5ecc642ac09255e9384e99 |
| packages/tenancy/scripts/installed-launcher.test.mjs | 60cd8ed5aab39b14202410da3366637b1e9a268a00dc810387e430fb8103e412 | ac0ed250a1e489e40964ade87cd2edeec92a4684fcb963c3eeb45d2f02a02133 |
| docs/implementation/017-context-darwin-bootstrap-fix.md | ausente; novo | informado externamente ao próprio texto |

Somente esses três paths escritos. Wrapper/helper instalado/core/doctor, flags,
pins/manifests, bridge, receipts, stories/registro e reports históricos intocados.
Sem revisão de outras frentes, origem ou handoffs, nem novo seam de setter.

Critério de parada atingido: patch pontual guard/teste/diagnóstico autorado. QA12
fará validação focal primeiro, suíte completa depois na mesma rodada e consumer/G5
somente se admitido. **G5 NÃO EXECUTADO**; nenhum diagnóstico/exit/artefato instalado
inventado. Waiver7 e requisito consumidor zero diagnósticos antes de emissão/runtime
inalterados. QA10/QA11 não são fechados pelo autor. Lacuna I2 permanece aberta.

Execução única por finding novo: leituras, busca dirigida de memória, autoria e
hashes; zero agentes/gates/tests/compile/build/install/pack/PG ou runtime. Sem loop
de status, replay de produto ou autoaprovação.

Memória consultada: **sim** — F8/I2 reaproveitados e busca dirigida QA11; evidência
QA11 e B1 fornecida no despacho fundamentam o patch, sem consumo de handoff.
