# 011 — QA independente do parent nativo pg-owned e rebind estrito

**FINDINGS_CONSOLIDATED / BLOCKED.** Lote estático concluído: **um MEDIUM de
binding do instrumento**, nenhum defeito de produção afirmado. Não houve runtime,
admissão, compilação ou alteração do parent FINAL. O rebind não foi aprovado nem
promovido a `FINAL_EXPLICIT_REBASE_AFTER_LINT_FIX`.

Escopo congelado: **REBIND_SCOPED_TO_384436B4_NOT_EXECUTABLE_AFTER_PRODUCT_CHANGE**.
O aviso superveniente do coordenador, QA `762eea00…06bd`, informa duas falhas novas
de produto/oracle e receipt revogado. Não foram lidos root/WIP, novos fixes ou
receipts concorrentes. Esse aviso é um motivo novo, não polling/retrabalho de prompt;
independentemente do finding abaixo, este freeze não autoriza execução posterior
às mudanças de produto. Somente coordenador altera ledger/story/plano.

## PG-PARENT-BIND-01 — MEDIUM: EXPECTED.new perde um leaf por chave duplicada

- **Owner:** autoria `sql-pg-owned-native-parent-author`.
- **Local virtual:** `artifacts[parent.mjs].sourceUtf8:27–31,43,524–526` no JSON
  FINAL `7ffcbc2c…423c`; a linha é do artifact, não do JSON físico.
- **Tipo:** falha de metadata/guard do instrumento; **não finding do produto,
  vazamento RLS, defeito pg ou reprodução runtime**.
- **Esperado:** o mapa executável `EXPECTED.new` contém os **14 paths distintos**
  do full14/frozenBindings, incluindo os dois children e seus hashes independentes.
- **Atual:** linhas30 e31 usam a mesma chave
  `packages/tenancy/tests/support/pg-owned-transaction-fault.ts`. A primeira tem o
  hash do **active-client** (`3e022e81…e47eb`); a segunda tem o hash pg-owned540dd5.
  A última propriedade prevalece: são **13 chaves efetivas** e nenhuma chave
  `packages/tenancy/tests/support/active-client-fault.ts`. O `frozenBindings.new`
  do mesmo record tem corretamente14 entradas. O loop de525 só percorre o mapa
  efetivo; classificador/full graph não substituem essa comparação ao freeze fixo.
- **Condição demonstrada sem JS:** extrair o literal JSON `const EXPECTED = …`,
  preservar os pares para detectar duplicatas e comparar seus paths aos14 pares
  selados. A diferença é exatamente o path active-client. Os hashes UTF-8 dos
  artifacts conferem: não é erro de coleta nem efeito das mudanças root em curso.
- **Efeito no rebind solicitado:** trocar estritamente os três hashes FINAL e
  `childSha256` conserva a duplicata. O hash ab01f992 do active-client continua
  sob a chave errada e é sobrescrito por66d44916. Esse texto derivado tem SHA
  `3337abd497c147913b7be08ae3319782968dc15ac113497646e128a37e464f84`, **não aprovado**.
  Os14 pairs derivados conferem384436b4, mas o guard executable ainda verifica13.
- **Critério de correção:** o owner deve entregar correção explícita e congelada
  da chave/metadata, de modo que `EXPECTED.new` tenha14 chaves únicas e seja igual
  ao full14 correspondente. Depois, rebind mecânico em novo record e admissão
  própria do freeze então vigente. Não editar este FINAL nem afrouxar mismatch.
  A troca do nome da chave não foi disfarçada como atualização de hash pelo QA.

Não foi encontrada outra divergência acionável nos deltas I/O examinados. Não se
reabrem findings de transporte/rescue já fechados; a correção futura pode reutilizar
esta revisão pelos hashes/deltas, sem repetir o lote inteiro ou runtime antigo.

## Integridade, overlays e reuso comprovado

| Input | SHA-256 |
| --- | --- |
| Parent FINAL JSON | `7ffcbc2cfcdfa6b204bc523b92f5bdac1adcebcb180fc6664e1a8529db11423c` |
| Parent911 source | `883ce500e3603da5714b5fb590d81847afec60f014499f9d8d2dec51d0d26f67` |
| Lint FINAL JSON | `140823cd2f1d18ae8c981ce5f1bdf0d5c9ae37951d675e74029739116a440e9b` |
| Test8 derivado | `9001fa8a39a59c82f8b27116ce39870ff27b64abcbedc872de7e03deb896ca88` |
| Full14 derivado, apenas esse freeze | `384436b4aac5cf0b37dcb0d40a3ed0ce7fc2f39d69517631c187719c160a69a0` |

Conferidos seis artifacts/hashes/bytes/linhas e seus diffs exatos;66 fontes `new`,
24 `shared`,5715 dependências físicas hash-matched; Dev6 por `files[].afterSha256`
e Test8 por UTF-8 do record, não por root em escrita. Os três before/after e oito
blocos movidos/inalterados do lint conferem. Os outros11 leaves do full14 não mudam.
Readonly usa RHS independente; closures de close mantêm captura, drain, timers,
contagens, END e schemas/protocolo. Não se repetiram os gates do QA independente.

Arquivo antigo252 decodificado **só em RAM**, hashes de todos os textos conferidos;
seis instrumentos baseline iguais ao QA4f82. Oito blocos de transporte/admissão são
byte-idênticos ao parent715. `verifiedProof` é idêntico, SHA
`fa23eb51490045a0374fc8c12c7c2c00fe4b965ca7586a7d26001da079483ca3`:
continua chamando verifiers/classifier/negative16 reais009, sem retorno fake.

## Cobertura estática do lote novo

| Faixa virtual | Conferência / limite |
| --- | --- |
| Parent127–325 | Frame64KiB/pending256KiB/total1MiB/2048/socket8s por geração; backpressure, auth/PID sem cancel-secret, extended opaco e unknown/notice fail closed. Uma geração; só commit-unknown admite segunda sequencial, depois do fechamento/ausência/oracle. |
| Parent327–383,547–713 | Schemas/chaves/run/scenario/phase fechados, sequence e RESUME únicos; gates exigem PID wire, BEGIN/savepoint e Ready T/E com ciclos quiescentes. Proof END não substitui causalidade; child faz comparações de identidade em RAM. |
| Parent693–711 | RTO/RELEASE originais restaurados uma vez somente depois de CHILD_REJECTED, ACK/Ready T antes de RESUME. Combo corta par após rejeição e exige CLIENT_END enquanto callback ativa. Root hold não é encaminhado. Nenhum replay de work/COMMIT. |
| Parent363–383,713–765 | Dez cenários confrontados com child66d44916: root rollback saudável/fault; recuperação savepoint/RTO; RELEASE nominal e após P; combo com tentativa pública root em client fechado; COMMIT saudável/incerto/tag ROLLBACK por22012 real. Contagens wire e erros SQL/eventos são distintos; deadline do supervisor não vira secundário SQL. |
| Parent487–516,713–742 | Verify-unit antes de Pool.end: backend descartado ausente/healthy legitimamente idle, app role read-only+LOCAL e canários fechados160/161; oracle independente18/19+catálogo. COMMIT incerto mantém classificação do caller apesar do efeito confirmado. Cleanup real exige DELETE RETURNING160 e oracle18 antes de liberar verify-cleanup. |
| Parent456–486,771–907 | Reap/grupo/streams → proxy/ambas as pontas → todos os PIDs wire e oracle tentados separadamente → metadata Pool.end → fixture.cleanup. Rescue finito conserva falha original; UNCERTAIN retém fixture/home/ownership. Presença falsy e dedupe Object.is; nada de getters/logs de erros privados. |
| Binding1–224 | Guard original PENDING; original009 verifica snapshots/grafo/receipts/outputs/flags/negative16 e exact7/native1, shared native0; before/after por caso e shared. Não foram consumidos receipts atuais. |
| Provision1–49; launch1–44 | Árvores privadas/dep copies verificadas, source/artifact hashes, inode de staging; env fechado e launcher/grupos herdados, sem serviço/supervisor adicional. Novo literal full14 derivado, mas não habilitado como execução. |
| Absence1–72; archive1–45 | IDs/portas/grupos owned, arquivamento verificado antes de remoção do staging/inode exato; safe gate exige witnesses/ausência independentes. Scripts apenas lidos, não invocados. |

Witness `client.error` é exclusivo da lane AC3; não aprova disponibilidade sem
handler externo. Root/child errors permanecem privados, P agregado externo opaco,
ordem preservada depois de cleanup. São constatações de source, **não AC3 provado**.

## Rebind / execução / parada

Os novos child66d44916/full14384436b4/lintrecord140823cd são deriváveis e conferidos.
Foram calculados apenas textos/diffs de substituição de hashes em RAM. **Não foi
emitido um execution record aprovado/runnable:** o mapa incompleto impede preencher
honestamente o estado FINAL. O JSON QA conserva os slots derivados, hashes e motivo
do bloqueio, não um atalho de import/admit/run do parent original.

Além da correção do instrumento, mudanças de produto anunciadas exigem os dois
FINALs, QA favorável, novo full14/child freeze e nova admissão. Não foi adotado hash
futuro ou código WIP. G3 exact7/native1 não é TSC PASS; G4/G5/AC3/Done não aprovados.

Ledger no [JSON próprio](evidence/011-pg-owned-native-parent-review.json):15 chamadas
Python de leitura/hash/diff. Uma exit1 foi **falha própria do leitor QA**, que
arredondou um slice selado para linhas; corrigido para bytes exatos sobre o raw
preservado, sem rerun de teste ou review completo. As demais exit0. Validação final
somente dos dois outputs e inputs imutáveis. Zero JS/Node/compiler/gate/SQL/DB/Docker/
TCP/sinais, install/rede, TMP, filho nativo/persistente ou subagente criado; cleanup0.
Só estes dois novos arquivos QA escritos; nenhum ledger/status ou FINAL alterado.
Memória consultada: **sim — resumo delegado, desenho/FINALs e QA4f82 reaproveitados;
sem MCP midtask**. Critério de parada atingido: lote concluído com blocker concreto.
