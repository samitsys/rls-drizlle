# 017 — F6: correção da fixture PackAuthority

Data: 05/11/2026. Owner I/@dev. **AUTHORED_PENDING_QA**, até revisão QA8.
Motivo novo: Q6-UNIT-02/HIGH; não é repetição de I2/F3 ou fase de produto.

## Evidência e diagnóstico

Lido `docs/qa/015-context-fixes-review.md`, finding Q6-UNIT-02, linhas88–106,
SHA-256 `0f7eaf735b10526313d3d9b10bb221f1575d2123f5aeded93dae8d5b59994b56`.
QA6 registrou680 testes,651 PASS/29 FAIL;16 falhas desse finding ocorriam na
construção da autoridade, antes das contraprovas TAR/proveniência/report.
Type/lint então tinham exatas7 upstream/zero locais e zero warnings. São fatos
históricos do QA, **não resultados depois desta edição**.

A fixture `authority(source)` usava buildFiles `index.js` mas declarava
origin.source `dist/index.js`. O decoder correto exige tanto o lookup no
buildFiles quanto `output.path === 'package/dist/' + origin.source`; o fixture
acabava descrevendo `package/dist/dist/index.js`. Não é defeito do root decoder.

## Diff mínimo de construção

Somente `packages/tenancy/tests/package-content.test.ts` foi alterado:

```diff
-source: member.path.slice('package/'.length)
+source: member.path.startsWith('package/dist/')
+  ? member.path.slice('package/dist/'.length)
+  : member.path.slice('package/'.length)
```

Esse recorte ilustrativo corresponde ao único ajuste semântico no construtor.
O tipo build, required, bytes, mode, hashes, buildFiles e paths físicos continuam
iguais. Metadata/package inputs e docs mantêm caminhos relativos a package ou
workspace, conforme sua origem; não sofreram o corte `package/dist/`.

`decodePackAuthority`, PackAuthority, inspector, source de produto, G5, LaunchProof
e gates não foram editados. Nenhuma permissão a dist duplicado, origem desconhecida,
metadata inválida ou path extra foi acrescentada ao guard.

## Pré-condições positivas e contraprovas preservadas

- Novo caso `Q6-UNIT-02: positive authority keeps build origins dist-relative and
  package/docs origins separate` exige `index.js` e `drizzle/index.js` para build,
  `package.json` para metadata, README opcional workspace e LICENSE como package
  input requerido. Exige aceitação do archive de baseline antes de mutar somente
  origin.source para `dist/index.js` ou `unknown/index.js`, que devem ser recusados.
  São bytes sintéticos de teste, não licença/metadata de release real.
- P02 exige aceitação das autoridades/archives A e B coerentes antes de cruzá-los;
  autoridades com bytes/mode ou metadata alterados são construídas fora da rejeição
  esperada, de modo que erro de fixture não satisfaz a contraprova de archive.
- P03 exige aceitação das baselines sem docs, com docs required e optional, antes
  dos negativos de omissão, conteúdo e inventário.
- P04 exige baseline aceita. Nos controles de metadata/imports/bin/source-map,
  a autoridade de cada candidato é construída **fora** do catch esperado. Para
  paths privados/não anunciados, conserva-se a autoridade positiva independente,
  mudando o archive; não se gera uma autoridade malformada para fazê-los rejeitar.
- P05 verifica o registro npm correto antes das mutações. P06 verifica o TAR
  anunciado antes de nomes/typeflags/duplicatas. P07 conserva a baseline válida
  anterior a octal/control bytes/padding/checksum/headers e demais negativos F3.
- L02 verifica os dois pares corretos de proof/observations antes do par cruzado e
  dos negativos de ownership/hash/lease. Os três casos I2 de recursos, negativos
  contextuais e CLI2 validam o report completo positivo antes das mutações.
- R01 constrói/aceita autoridade+archive fora da rejeição do report inválido.
  F01–F05 conservam seus controles positivos e suas assertions específicas.

Nenhum dos IDs16 citados pelo QA foi retirado ou convertido em catch genérico.
As contraprovas de unknown schema, binding, ownership, cleanup, contexto, octal,
LaunchProof e G5 continuam. Uma baseline recusada agora impede que o respectivo
teste avance para seus negativos; sua aceitação **ainda será observada por QA8**.

## Proveniência do source

| Arquivo | SHA-256 |
| --- | --- |
| package-content.test.ts antes de F6 | d598f658c441d622ae2a34f5ca859483f9358a6d8b3e586b76c0b4b21a463b73 |
| packages/tenancy/tests/package-content.test.ts após F6 | 1de9aaa976a12cccc7f5a635c647b1fda1da92cbf8d6cdd38bab5b5b11c0fb07 |

O hash deste relatório novo será informado externamente ao próprio texto. Snapshot
Q6, hashes de artefatos/receipts reais, reports antigos e documentos002 intactos.
Nenhum arquivo do owner F5/F4 ou dos demais owners foi escrito.

## Execução e parada

Uma execução de autoria F6, motivo **finding Q6-UNIT-02 real**. Somente leitura
bounded, busca dirigida na memória, edição dentro da allowlist e SHA-256. Zero
agentes, gates/lint/typecheck/test/build/install/pack/PG ou runtime. Nenhum recurso
externo criado; nenhum cleanup real necessário. Não se aguardou ou repetiu F5/F4.

Critério de parada atingido: correção de fixture e pré-condições positivas
autoradas, sem auto-QA. QA8 poderá observar resultados reais e decidir o aceite.
Não se afirma testes passando, compatibilidade, G3 PASS, G5 executado ou story Done.

Memória consultada: **sim** — contratos/proveniência I/F3 reaproveitados e busca
dirigida PackAuthority; o finding atual e o guard lido fundamentam esta correção.
