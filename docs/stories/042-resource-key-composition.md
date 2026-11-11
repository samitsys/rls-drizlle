# Story042 — X04-01: composição de chave de recurso

## Status, objetivo e autoridade

**Draft → Done — QA independente PASS (11/11/2026).** Início de X04 (cache +
search), a pedido direto do usuário ("implemente o X03 e X04 completo").
Pura lógica, sem dependência nova, sem Docker.

## Objetivo

`resourceKey` (`src/cache/resource-key.ts`) compõe uma chave de cache
canônica e **inequívoca** a partir das dimensões
app/environment/resource/version/tenantId + dimensões extras de escopo
(locale, forma da query, etc.). "Sem fallback bruto": uma dimensão vazia
lança erro em vez de produzir silenciosamente uma chave ambígua/colidível.

## Decisão de design — enquadramento estilo netstring, não separador

Em vez de um separador "improvável" (que sempre pode colidir se o valor
real contiver esse caractere), cada dimensão é enquadrada com seu próprio
prefixo de comprimento em bytes (`${bytes}:${valor}`), concatenadas
diretamente sem separador algum. Isso garante que duas composições de
dimensões diferentes NUNCA produzam a mesma string, não importa o
conteúdo (confirmado por teste: duas composições que colidiriam com um
separador ingênuo `:` produzem chaves diferentes aqui).

`shortenResourceKey` (SHA-256 hex) é oferecido como compressão de
identidade de comprimento limitado para backends com limite de tamanho de
chave — documentado explicitamente como **não** sendo uma garantia de
ACL ou anonimização (TSV: "hash not ACL or anonymization"). Formato
final/normalização/comprimento máximo permanecem explicitamente em aberto
(TSV: "Final format/normalization/max length pending") — não resolvidos
nesta rodada.

## Escopo e limites explícitos

- **Dentro:** `src/cache/resource-key.ts`, `tests/resource-key.test.ts`
  (node:test puro).
- **Fora:** normalização Unicode (NFC/NFD), limite de comprimento final,
  qualquer política de ACL/anonimização (explicitamente fora de escopo
  deste helper).
- **Allowlist:** `packages/tenancy/src/cache/resource-key.ts` (novo),
  `packages/tenancy/tests/resource-key.test.ts` (novo), esta story.
  Nenhuma dependência nova, nenhum arquivo frozen tocado.

## Critérios de aceite

- AC1: determinístico — mesmas dimensões sempre produzem a mesma chave.
- AC2: A/B mesma chave — `tenantId` diferente sempre produz chave
  diferente.
- AC3: duas apps/recursos — variar qualquer dimensão única produz chave
  diferente.
- AC4: enquadramento previne ambiguidade de separador entre divisões de
  dimensão diferentes.
- AC5: dimensões Unicode distintas de ASCII visualmente similar,
  permanecem determinísticas.
- AC6: valores de dimensão longos (10k chars) ainda produzem chave
  determinística, sem truncamento silencioso.
- AC7: dimensão vazia lança erro (sem fallback bruto), incluindo uma
  entrada de `scope` vazia.
- AC8: `shortenResourceKey` é determinístico, comprimento fixo (64 hex),
  chaves distintas permanecem distintas.

## Checklist, parecer e parada

- [x] Testes reais (node:test puro, lógica determinística).
- [x] Gates completos (lint/typecheck/build/test:tooling/npm test).
- [x] `docs/compatibility.md`: N/A — nenhuma dependência externa nova.
- [x] QA independente.

## Dev Agent Record — autoria e execução real, 11/11/2026

### File List

- `packages/tenancy/src/cache/resource-key.ts` (novo).
- `packages/tenancy/tests/resource-key.test.ts` (novo) — 8 casos.

### Verificação

- `npm run lint` / `npm run typecheck` / `npm run build` — limpos
  (artifacts=128, zero diagnóstico).
- `npm run test:tooling` — 37/37.
- `npm test` — 2287/2287 (2279+8, sem regressão).

Nota sobre o processo: várias execuções de gate colidiram com a rodada
de QA independente da story039 (gRPC) rodando em paralelo no MESMO
checkout — `EEXIST` no lease compartilhado `.checked-lease` do
`compile-checked.mjs`. Resolvido com retry simples após o lease liberar
(mecanismo de lease funcionou exatamente como desenhado: nunca permitiu
duas compilações simultâneas corromperem o estado). Nenhuma mudança de
código motivada por isso, só tempo de espera.

Memória consultada: sim (sessão corrente — roadmap TSV). Stop: autoria e
execução real entregues; aguardando QA independente.

## QA Record — revisão independente, 11/11/2026

**Veredito: PASS.** Revisão feita por subagente QA diferente do autor, sem
aceitar nenhuma claim por transcrição.

### Verificação analítica do enquadramento netstring

Lida integralmente `src/cache/resource-key.ts`. `frame(value)` produz
`${Buffer.byteLength(value,'utf8')}:${value}`, concatenado sem separador.
Tentei construir um contra-exemplo de colisão entre duas composições de
dimensões diferentes (inclusive com números distintos de elementos de
`scope`, já que o array pode ter comprimento variável): prova analítica —
dado um fluxo de bytes resultante de `frame(v1)+frame(v2)+...+frame(vn)`,
o parser determinístico (ler dígitos decimais até `:`, depois ler
exatamente esse número de bytes brutos, repetir) só admite uma única
decomposição possível em frames, para qualquer `n`. Logo dois fluxos de
bytes iguais implicam a mesma sequência de frames (mesmo `n`, mesmos
valores) — não há contra-exemplo possível dentro do próprio formato,
mesmo variando a quantidade de dimensões de `scope`. Isso é a prova
clássica de que o enquadramento por comprimento-prefixado (estilo
netstring) é livre de ambiguidade, independente do conteúdo. Não encontrei
nenhum contra-exemplo ao tentar construí-lo deliberadamente (dígitos dentro
do próprio valor, valores vazios adjacentes a valores numéricos, etc.) — o
teste do próprio autor (`framing prevents separator-collision ambiguity`)
já demonstra um caso concreto consistente com essa prova.

`shortenResourceKey`: confirmado ser só `createHash('sha256').update(key,
'utf8').digest('hex')` — nenhuma lógica de ACL/anonimização, exatamente
como documentado no comentário e no AC8.

### Reexecução dos gates

- `npm run lint` / `npm run typecheck` (nvm 26.13.0) — limpos.
- `npm run pretest` — `ADMISSION: CLEAN`, `artifacts=163`.
- `npm test` — 2295/2295, incluindo os 8 testes de
  `tests/resource-key.test.ts` (confirmados individualmente no output:
  determinismo, A/B, framing anti-colisão, unicode, valores longos,
  dimensão vazia, `shortenResourceKey`).
- `npm run test:tooling` — 37/37.
- Lane Docker: N/A (lógica pura, `resource-key` não aparece no mapa
  `lanes` de `run-tests.mjs`, roda só via `npm test` default).

### Conclusão

Nenhum achado. Implementação e testes corretos; decisão de design
(netstring sobre separador) correta e comprovada analiticamente, não
apenas aceita pela prosa do autor.
