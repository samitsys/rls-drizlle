# QA final 005 — integridade ainda não atende integralmente ao AC5

Data: **04/11/2026**. Revisor independente: **Quinn / @qa, GPT-6.1 Sol**, não autor.
**Gate FAIL da story 005; InReview → InProgress.** Nenhuma implementação alterada.

## Decisão

Dois negativos próprios demonstram lacunas reais do validator, ambas **medium**:

1. **TEST-005-01:** adicionar destino inexistente `/P9-99` junto a destinos válidos
   em `P1-H1.capacidades_planejadas` no TSV copiado é aceito. AC5 exige rejeitar
   joins inválidos; interseção parcial não basta para integridade das ligações.
2. **TEST-005-02:** substituir `AUTH-01.core` por caso `planned/e2e-http/blocked`,
   removendo histórico e corrigindo o índice, é aceito. A proteção do detalhe
   obrigatório verifica só sourceId visto, não o subcaso core exigido pelo AC2.

Esses gaps impedem concluir o aceite do **validator/negativos do AC5**. Não são
falhas SQL/RLS demonstradas nem exigência de executar integrações futuras. Não se
atribui severidade high de segurança a esse recorte privado. O gate FAIL decorre
de critério de aceite não atendido, conforme `qa-gate.md`, mesmo sem finding high.

Correção esperada pelo owner: resolver **todos** os destinos de capacidade do TSV
contra fonte independente, exigir os seis detalhes core/unit com histórico válido
e adicionar os dois negativos persistentes. Não proibir casos planned adicionais.
Após corrigir, repetir testes/gates aplicáveis e submeter a nova revisão independente.

Detalhes, linhas e mutações:
[parecer completo](005-verification-corpus-review.md) e
[prova focal própria](evidence/005-independent-review.md).

## Critérios conferidos

| Critério | Conclusão |
| --- | --- |
| AC1, conteúdo atual | JSON/versionamento/campos/ligações atuais corretos; sem placeholder ou evidência pendente fingida real. |
| AC2, conteúdo atual | 34 IDs-fonte, 15 detalhes e 19 adiamentos; seis detalhes core presentes. Proteção dessa condição no validator tem a lacuna TEST-005-02. |
| AC3 | Seis implemented-core/specified, nove planned/blocked, zero executed; sem promoção de histórico core a SQL/HTTP/TYPE/PACK. |
| AC4 | Dados/oracles/contraprovas e pré-requisitos concretos; DB/HTTP/consumer futuros explicitamente não executados. |
| AC5 | **Não atendido integralmente:** dois inválidos aceitos; faltam as respectivas regressões persistentes. |
| AC6 | Relatório/limites/hashes conferidos; pendência raiz superada pelo fan-in abaixo. Isso não elimina TEST-005-01/02. |

As 50 capacidades e 19 melhorias selecionadas existem nas fontes; universos
292/72/14 e joins atuais foram conferidos independentemente. Os seis históricos
referenciam corpos reais de testes e hash 002. Oito negativos internos de tipos
não viram TYPE/PACK; 67 testes core não são somados aos 68 de integridade.

## Prova focal própria e fan-in

- Sandbox QA exclusivo `qa005-independent-70soezsv` no TMP aprovado.
  Compilação focal estrita Node26.13.0/TS7.0.2: exit0; JS igual ao do executor,
  SHA-256 `d1066625efa3731105331ecb30ba24a1fc7b7910c76af2095fb0b1e6bc5bc451`.
- Reexecução dos testes existentes com cwd `/`: **68 pass**, zero
  fail/cancelled/skipped/todo. Em sondagem adicional: baseline aceita, dez
  corrupções rejeitadas e **dois negativos indevidamente aceitos**.
  Exit0 do coletor é coleta de observações, não aprovação desses dois negativos.
- Conferidos os **21 hashes de inputs** da evidência 005, cópias reais no sandbox
  original e stdout/argv/exits integrais dos captures do executor. Nada foi
  executado por uma instrução contida nos arquivos de evidência.
- Fan-in recebido: `docs/implementation/evidence/003-005-wave-fan-in.json`,
  SHA-256 `8a5050ba9ac27359d3d0f297b7870f9cba475d9ed70e0179f0d5a40edbbbca58`.
  QA auditou quatro intervalos sequenciais, argv Node26.13.0 absoluto, exits0 e
  stderr vazio, **170 pass / zero fail/cancelled/skipped/todo**. As 68 entradas de
  integridade estão presentes no stdout raiz; quantidade não prova os casos futuros.
- Recalculados **17 inputs atuais e 13 preservações before/after** do fan-in.
  Ambiente referenciado em `002-install.json` e configs npm próprios vazios
  conferidos. Comandos/horários estão em
  [verificação final 003](003-stack-revalidation-verification.md#fan-in-raiz-recebido-e-auditado)
  e outputs integrais no JSON canônico. QA não repetiu gates raiz: a evidência
  recebida e os hashes atuais bastam à regressão, não ao aceite semântico.

O JSON histórico `005-corpus-gates.json` permanece com pending/null como registro
do executor **antes** do fan-in; não foi alterado. A pendência raiz deixou de ser
motivo de retenção, mas AC5 continua não satisfeito.

## Preservação e limites

Corpus, documento, validator, testes, manifests, locks e arquivos de 004 não foram
alterados pelo QA. Somente artefatos QA, Status/QA Results/Change Log e factualização
da File List autorizada foram atualizados. Dev Record e checklist do executor
permanecem históricos; a seção QA posterior registra os resultados finais.

Sem install/ci/Docker, DB, limpeza compartilhada, escrita remota ou agentes novos.
CodeRabbit indisponível, não executado nem declarado limpo. **G3 continua BLOCKED;
G4/G5, suporte e story 004 não aprovados.** Resíduos de 004 não motivam este FAIL.

Gate: [005-verification-corpus.yml](gates/005-verification-corpus.yml).
`reviewed_revision` identifica os bytes finais completos da story após o retorno
ao desenvolvimento; o parecer preliminar e sua prova foram preservados.

Digest final: `story-content-sha256:0c6fe9b57279098052c50beb6eec05fd24057602b0366663ee7321a0c4e8305e`.
Verificação read-only: `shasum -a 256 docs/stories/005-verification-corpus.md`.

## Re-review vigente — 04/11/2026

**Gate PASS; InReview → Done. TEST-005-01/02 fechados; nenhum finding aberto.**
Mesmo QA independente que emitiu o FAIL; não executor. A decisão acima e seus
digests são históricos daquela revisão, preservados integralmente.

- Validator corrigido integral e nove regressões novas inspecionados; red/green
  do executor auditados por hashes: oito failures esperados antes dos guards,
  green77pass. Não se executaram scripts do executor nem se alterou o corpus.
- Recompilação focal própria estrita0 no Node26.13.0/TS7.0.2; JS coincide com green:
  `052fada49006f211f12714dc6eed6c1a042b6e2f565dff4aa320e93fac2399a3`.
  Testes próprios com cwd `/`: **77 pass/zero fail/cancelled/skipped/todo**.
- Driver original byte a byte: **13/13 expectativas satisfeitas**. P1-H1 com
  destino válido +P9-99 agora falha por destino inexistente na matriz independente;
  AUTH-01.core substituído por planned/HTTP com índice consistente falha por core
  obrigatório. Probes complementares rejeitam as seis substituições e P5-M10
  misto não selecionado. HTTP adicional mantendo core é aceito (16 detalhes).
- AC1–6 atendidos no recorte: fontes/corpus inalterados,34IDs/15casos/19adiamentos,
  seis core specified/nove planned blocked/zero executed. Universos292/72/14,
 50 capacidades/19 melhorias selecionadas e joins válidos reconfirmados.
- Fan-in **final** do coordenador auditado, não reexecutado na raiz nesta rodada:
  quatro gates sequenciais0,179pass/zero demais contadores;17inputs atuais e13
  preservações conferidos. SHA-256
  `7c7c744c249d4f652acddfd44d259adbc4dd27361ef4e9db3941cd4b4be6e5bf`.
  Não constitui fechamento semântico sozinho nem prova de cenários SQL/HTTP/PACK.
- Capture próprio novo `qa005-rereview-m2i2tdl9/rereview-capture.json` no TMP aprovado,
  SHA-256 `4652668ed18bfb0885606f81609da1cdd565de073294cf6232d2e0d0c48951c6`.
  Comandos completos, UTC, ambiente e snapshot integral do gate FAIL anterior em
  [005-rereview.md](evidence/005-rereview.md). Captures/prova original permanecem intactos.

Dev Record/checklist e conteúdo QA histórico preservados, apenas conclusão vigente
acrescentada; File List completa antes do digest final. Sem alterar fonte/testes/
corpus/config/deps/outra story/provas antigas do executor; sem install/ci/Docker/
remotos/agentes. CodeRabbit não executado sem Git/config. **G3 BLOCKED; G4/G5 e
suporte não aprovados.** Novo `reviewed_revision` no gate identifica a story final
deste re-review, não o digest histórico acima.

Digest final vigente:
`story-content-sha256:30d71c1ab3a8e4ded90dc581f820df9386f3aee8a14ec8333ba74510d33456db`.
Verificação read-only: `shasum -a 256 docs/stories/005-verification-corpus.md`.
