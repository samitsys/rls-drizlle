# 011 — QA independente do overlay de testes V4 FINAL

**Resultado: STATIC_DELTA_NO_NEW_FINDING.** Nenhum finding acionável novo no delta
cumulativo V2→V4 examinado. **TEST-011-02 e TEST-011-03: STATIC_FIX_ACCEPTED_BY_OVERLAY_MANIFEST**
`68f07027375be60e727e4f516fab81533ceec8e31786376db97e5439e5c4face`.
Isso encerra somente as respectivas lacunas de assertions nesse snapshot; runtime
e contraprovas continuam PENDING. Não altera o review histórico ou sua disposição
no manifest V2. Não é QA-B, G4/G5, PASS de produção, apply ou transição de story.

## Integridade e proveniência

| Objeto | SHA-256 |
| --- | --- |
| JSON V4 FINAL | `249a59f2fdbd61e5ec06133cf856d54378fdbf15cf0783d00a1ff98db8eda795` |
| Source futuro `sql-executor.integration.ts`, 43.509 bytes/657 linhas | `e15c07e9e53c5a1e64cf9818181ef58becba9a12cfe779a9c94bc35d1209b257` |
| Manifest V2 imutável | `ac8c5403554d51c89892fadf0c9c999beda5a0b3e6fb67e022f19edfeb2b03d5` |
| Manifest V3 histórico | `4d0d63117cd88a3dd2a674572331fbc35eb25ae94fc8be31c321ce92c25131f2` |
| Diff V3→V4 | `ee2a91f528d87e6e31271541c1fbce53ed60e44cead7caa7f24d167784fd1d90` |
| Diff V2→V4 | `407689d951bf86ce819ae1a5d9fa28c7873289a902e218593d009c2cdf4c8baf` |

Quatro UTF-8/tamanhos/linhas, manifests e diffs desde `/dev/null` foram recalculados;
diffs V2/V3→V4 reconstruídos integralmente em memória. Só a integração mudou.
Os outros três **records candidatos inteiros** são iguais em V2/V3/V4. `history[0]`
reconstrói os bytes exatos do JSON e relatório V3; os pais embutidos conferem.
V2/produção/QA FINAL de origem permanecem nos hashes declarados. Quatro targets
reais continuam ausentes. Nenhum candidato foi aplicado ou executado.

## Assertions revisadas — linhas do sourceUtf8 V4

| Escopo | Conferência e disposição |
| --- | --- |
| **TEST-011-02**, 422–435 | Depois da conclusão do nested de sucesso, SELECT externo exige exatamente `{id:106,tenantId:a,value:'nested_ok'}`. Outro SELECT exige a mesma tupla após o rollback107;107 permanece ausente e GUC externo é `a`. DELETE106 RETURNING exige a tupla completa. O falso positivo de106 nunca sobreviver/DELETE vazio deixa de satisfazer essas assertions. **Aceite somente estático.** |
| **TEST-011-03**, 52–91 | Witness novo por unidade, armado antes do acquire; identifica o primeiro PoolClient real, conta acquire/release e aceita sinal **literal true** somente no release desse objeto. Aguarda end/remove desse mesmo client com prazo; eventos de outro client não suprem a falta. Dispose remove somente os próprios listeners. Não há query/release/end/RESET no listener. |
| Preflight sujo, 479–512 | Exige reacquire do client preparado, erro exato e work0; `witness.wait` termina antes do oracle/B e do shutdown. B usa a mesma factory, um acquire de objeto diferente e tupla B completa. GUC externo e oracle permanecem. |
| Work A falho, 522–540 | Registra PID no tx nativo antes do throw original; mesma identidade do erro, witness do client adquirido, descarte antes de B, oracle independente e B exato. Client é retirado por destructuring antes de serializar a evidência. **TEST-011-03 aceito somente estaticamente**, nos três perfis. |

### O sinal público de release não é uma expectativa falsa

`PoolClient.release(err?: Error|boolean): void` permite true (`@types/pg:320–321`).
O overload de `Pool.on('release',...)` em `@types/pg:238–242` declara seu primeiro
argumento como **Error**, mais estreito que os valores emitidos nesse pin.
O teste recebe **unknown**, sem cast ou alteração dessas declarations.

No `pg-pool@3.14.0` instalado, `_releaseOnce` repassa o argumento sem normalização
(`index.js:369–378`); `_release` emite `release, err, client` **antes** de decidir
a remoção (`384–397`). O adapter de produção FINAL de origem chama literalmente
`client.release(true)` em falha. Assim, true é expectativa sustentada por código,
**ainda não observação runtime**. Release normal transmite undefined; RESET,
idle/lifetime/maxUses ou shutdown posterior não o transformam em true. Mesmo uma
remoção tardia não basta para satisfazer `discardSignals===1`. O witness precisa
concluir dentro do work do ownedPool, antes de seu Pool.end.

## Novo caso setter e preservações

- `setterFault:259–357` segue o desenho FINAL de100 linhas: oracle fechado, login
  direto/PG180006/PID/PLpgSQL trusted+USAGE, DO constante, chave ausente **NULL**,
  release preparatório normal e reacquire do mesmo objeto/backend. Não há setter
  preparatório para a chave reservada, GRANT corretivo, stub ou query interception.
- Usa factory real com `plpgsql.fixture_tenant`, authorizer contado e work0; exige
  DrizzleQueryError com **query exata do setter**, params canônicos em memória e
  cause pública42602/message/detail esperados. Preflight, validação, timeout ou
  erro arbitrário não passam. Declarations públicas RC.5 sustentam os campos.
- Release true/end/remove de P0, substituição de objeto/PID e ausência de P0 são
  exigidos antes do oracle pós-falha; depois há controle B obrigatório com policy
  normal. `done` só ocorre depois do fechamento do ownedPool e oracle final.
  Queries/params/causas privados não entram em `setterFaultEvidence`.
- **SQLSTATE, ordering, ausência de backend e controle B não foram observados.**
  O protocolo é candidato falsificável, AUTHORED_RUNTIME_PENDING, não prova nativa.
- `ownedPool` é byte-idêntico ao V2/V3: hash
  `f35c99eb876170591895062ff80ef38d94af21d78a1ec71c838a01e0669f68af`.
  Conserva condição terminal atual, deadline e guarda de teardown de TEST-011-01,
  sem reabrir seu aceite estático anterior. Setter inteiro é idêntico ao V3:
  `85a27ed2399e5544fcea552a401f5c83a9990426c66a2f6327a8ae22b63d7c44`.

## Feedback reaproveitado e limites obrigatórios

Raw V4 conferido por hash, sem novo compiler: node/showConfig exits0; **um noEmit
native1**, sete tuplas completas path/posição/código/mensagem exatamente iguais
às aceitas do pai, zero novas/locais/TS2578. Grafo635 inclui os inputs TS do overlay
e também uma declaration `.d.mts`. Flags da base permanecem, incluindo
strict/EOPT/noEmitOnError/skipLibCheck:false. É snapshot focal com sealed010 original
e produção parent `adaafd8…55df`, não grafo integrado nem tsc PASS/emissão admitida.

**Atenção ao HIGH ativo:** `ownedPool:113–117` instala listener `client.error`.
Isso evita a condição sem handler e pode mascarar QA011-ACTIVE-CLIENT-01; essa lane
não é prova de correção do HIGH. O record de remediação de produção em escrita
**não foi lido**. Rebase futuro ao observer exige cenário explícito e nova evidência;
este review não afirma matriz global completa nem fecha finding de produção.

AC3 diagnóstico permanece BLOCKED/sem aceite humano; hidden rollback e sinais
continuam pendentes. G3 parcial7 não é PASS; QA-B/G4/G5 continuam sem waiver.
Contraprovas de normal release+RESET/eviction, client errado e eventos faltantes
precisam da lane nativa autorizada; não foram simuladas para gerar um PASS estático.

## Execuções e cleanup

[JSON próprio](evidence/011-overlay-v4-review.json):11 chamadas Python pré-selagem,
oito exit0/três exit1. Os três exits1 são **falhas próprias do parser QA**, não
findings do candidato: pressupor prefixo `b/` no diff, filtrar o grafo somente por
`.ts` e cortar uma newline do bloco antes de conferir seu hash. Seleções corrigidas
e verificação consolidada final exit0; nenhum checker/probe/gate repetido.
Validação final só de JSON/links/hashes dos artefatos próprios.

Zero runtime JS/TS, TSC novo, DB/Docker, install/rede, TMP, Pool/listener/socket,
filho persistente ou subagente criado; nenhum MCP midtask. Só estes dois arquivos
QA foram escritos. Memória consultada: **sim — contexto delegado, contratos e
review FINAL reaproveitados; sem nova consulta MCP**.
