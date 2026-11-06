# 011 — correções focais do diagnóstico setter

**DIAGNOSTIC_FIX_CANDIDATE_FROZEN_PENDING_INDEPENDENT_REVIEW.** Correção de
instrumentação de teste, não bug de produção, causa SQL recuperada ou aprovação
dos findings. Sem instalação, TSC/checker, JS/emissão, runtime, DB ou testes.

## Inputs imutáveis e ownership

- Triagem: `evidence/011-setter-failure-triage.json`, SHA
  `922db546b108f97fca6bbdf0c4000cd0f386228dd11b8c7bd78438916f005621`.
- Parent diagnóstico: source
  `5418d644303d8bdba3c297b4b65a7e99321107ea37e3c15745ce1bb0b53a2c9c`,
  manifesto `d71c594ac387fb9de636b72406c4b2610361dc1a8ec1486172d1be8fa26766e4`.
- Review: `evidence/011-setter-focal-execution.json`, SHA
  `4a0762f3e8c2ed4fc4f4e7f10e6574ba74b3386275f153e51a9962a858b91e93`.
- Raw SQL anterior: SHA
  `0bbc2089122bfa1120ea4066dd5aa3bdb79200132c495aa0b0b47a1e81d2abfd`.

Frente `sql-setter-diagnostic-fix-author` conferida no registro prévio do
coordenador, somente em leitura. Ownership desta entrega: apenas candidato futuro
`packages/tenancy/tests/sql-executor.integration.ts` no TMP e estes dois novos
records. Unit settlement, parent nativo, produção NEW5, helpers010, runner e todos
os FINALs012 não foram alterados. Não houve leitura de WIP desses owners.

## TEST011-FOCAL-DIAG-01 — snapshot validado

No `capture`, cada propriedade pública `code`, `operator`, `query`, `errors` e
`cause` é lida uma vez por valor visitado, em variável `unknown`, dentro do try
existente. SQLSTATE e operador armazenam somente a **mesma string validada**, ou
null; query só produz hash e flags conhecidas. Objetos unknown de cause/errors
servem apenas à travessia, nunca são colocados nos facts JSON.

Throw de getter continua incrementando `diagnosticCaptureErrors` no catch, sem
substituir ou relançar outra exceção no lugar do primário. Nenhuma leitura nova de
message/detail/stack/params/DSN/AssertionError.actual/expected foi introduzida.

## TEST011-FOCAL-DIAG-02 — limite e rota próprios

`errors` é capturado como unknown, validado com `Array.isArray`, e seu length é
capturado uma vez e validado como inteiro seguro não negativo. O loop usa somente
contador próprio `0..7`, com leitura indexada única de cada posição. Não chama
`slice`, `entries` ou iterator do valor observado.

Forma/length inválidos marcam **truncated e captureErrors**; mais de oito posições
marca truncamento. Permanecem 12 facts, profundidade4, 16 capturas e128 marcas.
O limite é de travessia de metadados: **não é sandbox contra getter/proxy que nunca
retorna**, nem novo timeout/monitor/supervisor.

## Preservação textual e mapa

O delta está restrito ao `capture` (**+15 linhas líquidas**) e aos números do mapa
das90 marcas. Fonte passa de893 para908 linhas; todos os sites foram conferidos
contra as chamadas literais, com deslocamento+15. Não são linhas de stack/throw.

Reutilizado o leitor textual SHA/sections/regex/difflib da triagem, sem executar
instrumentos serializados como código e sem parser TS/checker:

- Fora de capture/map, fonte byte-idêntica ao parent diagnóstico.
- Setter, ownedPool e main inteiros byte-idênticos ao parent diagnóstico.
- **41 assertions setter, quatro ownedPool e quatro oracleRls**, mesma ordem e
  tokens do V4; oito funções auxiliares/não selecionadas byte-idênticas ao V4.
- Todos os20 IDs/corpos retidos. Selector continua exclusivamente
  `--case SQL01-SETTER-FAULT`, antes de localDocker; quatro AUTH/CTX não repetidos.
- 42602, work0, discard/substituição/backend/B/oracle18, counters, rethrows e ordem
  `[primary, ...cleanup]` preservados. Sem SQLSTATE alternativo ou tolerância.
- `complete:false`, `sqlSubsetCompleted:false` e exit não zero mesmo em sucesso
  focal permanecem. Nenhum resultado focal foi observado nesta autoria.

## Freeze

Manifesto: `eaa730c2977b3caa403845fd0bf4b184d3574d2aad52b1351ff819518e3929de`.
Source: `d0dfa906af0253e79631c469a5f81369a7fc8e3a857454ccdf013389579c1a6b`.
Diff focal → novo:
`5bbf7dc3be2288cbcc77d2a1389eb48cb725d5169ed722cbb208c8948f5fa9ca`.

[JSON novo](evidence/011-setter-diagnostic-fixes.json), SHA
`76adece3c34bc92eaeaba9b5ef6559a3655459aa9668e5d6bb934e1f2cd2c204`:
UTF-8 focal e V4 integrais, candidato novo, diffs contextuais, manifesto,
sourceLineMap90 atualizado, comparações e findings do review preservados como dados.
Baseline real continua ausente/null; nenhum apply.

## Ledger e cleanup

| Execução | Motivo | Resultado |
| --- | --- | --- |
| Leituras/metadados e materialização Python | Dois findings novos de instrumento; reutilizar922/4a076/V4 | exit0 |
| Patch e extração do mapa | Snapshot único e loop próprio; recalcular90 linhas | exit0 |
| Comparação textual/selagem Python | Preservar assertions/fontes/diffs antes do cleanup | exit0 |
| Auditoria final dos records | Hashs/mapa/imutáveis/ausência, não teste ou QA | exit0 |

Nenhum teste foi repetido para coleta, parser, formato ou PID. TMP próprio
`011-setter-diag-fix-r8asz5th` removido após serialização; ausência verificada na
mesma execução. Nenhum subprocesso, grupo próprio, Pool/socket/backend/container/
rede foi criado; resíduos owned: **zero**. Serializador Python PID29851 confirmado
ausente após seu término; grupo compartilhado não foi sinalizado.

A causa/SQLSTATE efetivo continuam desconhecidos; histórico4 IDs concluídos,
setter sem causa retida e15 não alcançados permanece. Próximo passo exige review
independente favorável e despacho próprio para admissão/focal, sem auto-loop.
G3 partial exact7/native1 não é PASS; HIGH, AC3 oculto não aceito e G4/G5 não foram
aprovados. Não houve mudança de story/plano/QA/coordenação.

**Memória consultada: sim — despacho, triagem922, review4a076 e comparação textual
anterior reaproveitados. Sem MCP midtask/subagente ou pesquisa reaberta.**
