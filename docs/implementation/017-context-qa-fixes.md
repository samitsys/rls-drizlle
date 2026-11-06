# 017 — Remediação F3 dos findings Q4

Data: 05/11/2026. Owner I/@dev. Estado: **AUTHORED_PENDING_QA**.
Motivo novo: despacho F3 para Q4-TYPE-02/03/04 e Q4-LINT-03. Não é replay de
I1/I2 nem fase nova de produto. Autor não aprova a remediação.

## Evidência lida e escopo

- `docs/qa/015-context-runtime-review.md`, tabela e relatório integral;
  SHA-256 `6e378aa64002aa3ede78c40af0598887b0c13b3f7833397e0a919c86b848f3fe`.
- `docs/qa/evidence/015-context-runtime-raw.json`, integral;
  SHA-256 `1f23351a65203c0ebcc3ee497b9469020b251084f3fb946178cb13c469ac5f63`.

Q4 observou lint exit1/9 warnings e checker nativo1 com sete tuplas aceitas **mais
seis locais**, admission BLOCKED. Cinco diagnósticos locais e quatro warnings
pertencem ao escopo I deste lote. Nenhum unit/SQL/G5 foi executado por aquele QA.
Esses são resultados históricos Q4, não resultados depois deste delta.

Escrita somente nos três arquivos I abaixo e neste relatório novo. Não houve
escrita em consumidores/templates, contratos TS instalados, manifests, configs,
flags, source R/D, testes/helper T/F2, snapshots, receipts, reports anteriores,
stories ou registro. Sem novo seam de transporte/setter ou reescrita014.

## Rationale por finding — autoria, não aceite

| Finding | Alteração mínima | Invariante preservado |
| --- | --- | --- |
| Q4-TYPE-02, TS2345 em integration:467 | K-BIN ganhou branch próprio antes de `observed`; demais casos compartilham somente CliFacts | Processo continua correlacionado por command ID, case ID, ordinal/proveniência e igualdade dos fatos; sem cast da união |
| Q4-TYPE-03, três TS2339 em package-content:828–830 | `.value` de inventory/unknown é capturado em const imediatamente após os guards observed, antes das closures | Mesmas contraprovas schema/check/findings, promoção indevida e recursos; nenhum negativo removido |
| Q4-TYPE-04, TS2322 em helper:1200 | pendingCases usa switch exaustivo e constructor tipado chamado com cada discriminante literal | Cada CaseResult mantém correlação com FactsFor; todos continuam NOT_RUN/not-observed com reason original, ID inválido falha; sem any/assertion de união |
| Q4-LINT-03, regex de controles em integration:43 | Limite UTF-8 original mais loop `charCodeAt`, recusando U+0000–U+001F | U+0020 e demais caracteres antes admitidos não são reinterpretados; sem regex mascarada/supressão |
| Q4-LINT-03, octal TAR em helper:351 | Decode latin1 byte-a-byte e charCodeAt: espaços somente à esquerda, NUL/espaço somente no padding à direita, um ou mais dígitos0–7 | Campo vazio, controle embutido, tab/newline,8/9 e high-bit não são octal. Latin1 impede high-bit ser mascarado em dígito ASCII; bounds/integer/checksum e demais guards TAR permanecem |
| Q4-LINT-03, throw de cleanup em helper:1846 | Primary capturado por presença; verificação/oracle/cleanup aguardados fora de finally; falhas dos ports e cleanup são conservadas separadamente | Oracle posterior não sobrescreve primary. Os dois passos de cleanup e checks de ausência/ownership continuam; incerteza mantém unsafeChildren e veta remoção |
| Q4-LINT-03, throw de drain em helper:2071 | Falha de work capturada por presença; worker.close aguardado em bloco próprio; resultado false/rejeição capturado como drain failure; combinação lançada depois | Falsy primary não desaparece, causa de close não substitui work; close idempotente/fallback, deadlines, child/socket quiescence e retenção por incerteza permanecem |

As linhas da tabela são as do finding Q4, não posições do arquivo já alterado.
`throwInstalledFailures` é helper puro de infraestrutura privada, não export do
pacote/runtime: preserva o primary escalar/objeto/erro por identidade, conserva
cleanup separado e só agrega causas distintas por Object.is. Não percorre ou
achata AggregateError fornecido pelo consumidor e não serializa valores/causas.
Nenhum throw ocorre nos dois finally antes apontados: a agregação é posterior ao
fechamento aguardado. Pool shutdown e internals do worker não foram modificados.

## Regressões autoradas (não executadas)

- Teste puro de transporte de falhas para primary undefined/null/false/0/string
  vazia/AggregateError opaco, cleanup undefined, deduplicação por identidade e
  combinação primary+cleanup. Synthetic DATA, não resultado observado.
- Extensão do teste TAR existente: control bytes/tab/newline/8/9/high-bit e NUL
  embutido recusados; padding de espaço válido continua aceito. Checksums desses
  headers são recalculados pelo encoder de dados do teste, para não confundir
  rejeição octal com checksum inválido.
- Negativos anteriores de IDs/binding/ownership e os controles23+11 continuam
  presentes. Nenhum valor sintético foi convertido em receipt/PASS de execução.

PackAuthority, LaunchProof, inspeção TAR, G5 antes de emissão/runtime e
fixtureResources por cluster permanecem na mesma fronteira. G5 exige native0/
zero diagnósticos; as sete tuplas upstream G3 não autorizam o consumidor e não
significam TSC PASS. A lacuna017 de fault de setter instalado continua explícita
no relatório I2, fora deste lote.

## Arquivos finais para overlay Q5

| Arquivo escrito | SHA-256 |
| --- | --- |
| packages/tenancy/tests/installed-consumer.integration.ts | 3ea79f3ea3b48fd8da05d31f03f31731017a5b7c7bae17364595e47aa30db5f6 |
| packages/tenancy/tests/package-content.test.ts | d598f658c441d622ae2a34f5ca859483f9358a6d8b3e586b76c0b4b21a463b73 |
| packages/tenancy/tests/support/installed-consumer.ts | 9c816b26318b3cbcbd012af9772baee523947c53060130c8698b574973441777 |

O hash deste relatório é informado externamente ao próprio texto. Não substitui
o manifesto/snapshot Q4; coordenador pode aplicar somente os três arquivos deste
owner no overlay, junto aos arquivos F2, para revisão Q5 independente.

## Execuções e parada

Uma execução F3, motivo **finding/delta Q4 real**. Atividades: leitura das fontes e
evidências Q4, busca dirigida na memória, edição dentro da allowlist e hashes por
`shasum -a 256`. Zero agentes, compiler/typecheck/build/lint/tests, PG/install/pack
ou runtime. Nenhum recurso de teste criado; nenhum cleanup real foi necessário.
Não se esperou D2/T3/F2 nem se consumiu handoff alheio. Reports I1/I2/Q4 intactos.

Todos os fixes source deste lote foram autorados; critério de parada atingido.
Somente QA poderá confirmar se os diagnósticos/warnings desapareceram e admitir
os gates seguintes. Reexecução Q5 é justificada por esses findings e novos hashes,
não por repetir I1/I2. Não há autoaprovação, mudança de status ou gate verde novo.

Memória consultada: **sim** — contexto I1/I2 reaproveitado e busca dirigida Q4/017;
a tabela/raw atuais do QA, não memória histórica, fundamentam esta remediação.
