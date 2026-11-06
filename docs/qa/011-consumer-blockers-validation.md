# 011 — Validação isolada dos bloqueios de consumo

## Escopo autorizado

Em 05/11/2026, o usuário autorizou seguir com os testes propostos após o relato
de `dist/drizzle/index.js` vazio e das falhas O09/M06. Esta frente QA não é autora
dos fontes e não assume o ownership da implementação paralela.

## Plano registrado antes da execução

- Conferir os seis hashes Dev e os oito hashes do documento Test; copiar todos os
  fontes, testes, scripts, manifests e configs necessários para um diretório owned
  isolado. Dependências instaladas são somente leitura; sem instalação nova.
- Executar uma vez `npm run lint`, `npm run typecheck` e `npm test` nessa cópia,
  preservando logs brutos, exits nativos e classificação exata do pipeline.
- Motivo: primeira validação independente desta frente sobre o freeze observado.
  O relato 499/501 não contém logs/stack necessários para confirmar as assertions
  responsáveis. Não repetir a investigação histórica de rollback upstream.
- Reutilizar o pipeline009 e seus negativos sem alterar flags, pins ou oracles.
- Não executar build/pack/SQL/HTTP/consumer enquanto os bloqueios unitários
  persistirem; não escrever `dist`, recibos ou fontes do checkout compartilhado.
- Conferir integridade dos inputs após os gates; remover somente a cópia owned e
  verificar sua ausência na mesma execução. Logs e resultado permanecem como prova.

## Triagem estática prévia, não verdict de runtime

- O09: a expectativa em `tests/sql-executor.test.ts` antecipa o motivo de controle
  `transaction`, também presente nos canais client/cleanup. O desenho pg-owned §7
  determina que esse fallback permaneça na categoria já capturada. PGC04 testa
  explicitamente esse contrato novo. Conferir o runtime antes de propor remediação.
- M06: `rollback()` conserva o abort root e `run()` volta a registrar a mesma
  referência quando encerra a callback abortada. A assertion exige snapshot com
  uma entrada. Isso não demonstra, sozinho, criação de duas identidades distintas.

## Limites de coordenação

Os 14 hashes conferiram. O documento Test declara FINAL, mas seu JSON ainda estava
ausente e o registro principal mantinha o owner Test como `dispatched`. A cópia
isolada só caracteriza os bytes observados, não encerra esse owner, não aprova
QA-B/G4/G5 e não libera distribuição ou integração012/014.

## Resultado

**BLOCKED para avançar a artefato/consumo; rodada diagnóstica incompleta, não QA-B.**
Node observado: `v26.13.0`. Inputs do checkout e da cópia permaneceram iguais aos
hashes coletados. Resultado bruto e logs:
[`result.json`](evidence/011-consumer-blockers-validation/result.json).

| Execução, uma vez cada | Exit | Resultado / motivo |
| --- | --- | --- |
| `npm run lint` | 1 | Primeira checagem independente: três warnings, bloqueados por `--deny-warnings`. |
| `npm run typecheck` | 1 | Exatamente sete diagnósticos aceitos, zero novos. **Não TSC PASS.** |
| `npm test` | 1 | Primeira reprodução independente de O09/M06; runner reportou303 PASS/307, quatro falhas. Duas são assertions confirmadas e duas decorrem da cópia incompleta desta frente. Não equivale à suíte501. |

Preparação de testes: `WAIVER_APPLIED`, full/target native exit1, emitter exit2,
wrapper exit0, sete aceitos e zero inesperados em cada passagem. O próprio pipeline
executou suas contraprovas; nenhum oracle/flag foi alterado. O recibo da cópia foi
revogado após runtime não zero, sem lease residual. `RUNTIME_RESULT` reportou
`groupEmpty:true`; a cópia owned foi removida e sua ausência conferida. Evidências
brutas permanecem; nenhum build/pack/SQL/HTTP/install/publicação foi executado.

### Findings confirmados e remediação proposta aos owners

1. **TEST011-O09-CATEGORY — oracle antigo incompatível com §7 vigente.**
   `sql-executor.test.ts:342` falha em `Object.is` ao comparar a ordem, não por
   perda demonstrada de causa. Nesse controle, `transaction` também está no canal
   client/cleanup; pelo novo contrato não deve ser antecipado como fallback.
   Ordem derivada do source: `[primary, observer, transaction, undefined, null,
   -0, 0, NaN, late, release, close]`. Proposta: atualizar apenas essa expectativa,
   mantendo todos os motivos, distinção `-0/0`, dedupe e assertions de descarte.
   Não modificar a política de produção para restaurar uma ordem supersedida.
2. **TEST011-M06-SNAPSHOT — duplicação de referência no snapshot interno.**
   `transaction.test.ts:104` falha na contagem (`2 !== 1`). As assertions anteriores
   de mesma referência no rollback repetido/getter/rejeição passaram. O source
   conserva o abort em `transaction.ts:149` e o registra novamente em `:235`.
   Isso **não prova duas identidades diferentes**. Proposta ao owner Dev: evitar
   registro duplicado da mesma causa por `Object.is`, preservando as duas causas
   quando distintas, taint, abort persistente e o oracle estrito de M06.
3. **TEST011-LINT — três warnings sem waiver.**
   `executor-implementation.types.ts:158` (`no-self-assign`),
   `support/active-client-fault.ts:170` e
   `support/pg-owned-transaction-fault.ts:297` (`no-unsafe-finally`). Corrigir o
   formato dos testes sem supressões, preservando o negativo readonly e a semântica
   de cleanup/falha. Os dois últimos não foram executados em PostgreSQL nesta rodada.

### Falha própria de instrumentação, não findings do produto

A cópia desta frente omitiu documentos que também são inputs runtime de testes:
`docs/implementation/evidence/013-fixtures.json` e o corpus/fontes de
`verification-corpus.test.ts`. `doctor-profile.test.js` falhou em ENOENT e
`verification-corpus.test.js` em `repository corpus missing`, antes de registrar
seus grupos. Por isso303/307 não pode ser apresentado como execução completa nem
como quatro defeitos da biblioteca. O isolamento das dependências por symlink é
exclusivo deste diagnóstico, **não smoke test de consumidor instalado**.

Os logs existentes bastam para identificar essa falha de montagem e os bloqueios
O09/M06/lint. **Nenhum rerun para maquiar o relatório.** A próxima rodada justificada
por correção de código deve incluir esses inputs documentais no snapshot e verificar
o conjunto de suítes antes de rodar. Ainda requer freeze coordenado e QA independente;
esta frente não sobrescreveu os arquivos dos owners para aplicar as propostas.

### Arquivos desta frente

- `docs/qa/011-consumer-blockers-validation.md` (este relatório).
- `docs/qa/evidence/011-consumer-blockers-validation/{result.json,lint.log,typecheck.log,test.log,checked-test-last.json}` (coleta bruta gerada).

Subagentes: zero. Gates executados: uma vez cada. Repetição de gate nesta frente:
zero. Falha própria: montagem incompleta do snapshot, explicitada acima. Registro,
checklist/status/File List da story e entregas FINAL dos outros owners não foram
alterados; não há autoaprovação nem avanço de lifecycle.

Memória consultada: sim — autorização pg-owned, ownership, ADR0006/0007/0008 e
históricos reaproveitados; nenhum probe antigo repetido.
