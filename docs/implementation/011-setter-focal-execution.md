# 011 — Review independente do diagnóstico focal do setter

**BLOCKED_STATIC_DIAGNOSTIC_SANITIZATION. Fase 2 não executada.** O review completo
do delta encontrou dois problemas de sanitização/limites no coletor. Nenhum TSC,
emissor, driver focal, JS, DB ou repetição da matriz foi executado nesta chamada.
Os findings são do **diagnóstico de testes**, não da produção011 nem explicação da
falha SQL anterior. Owner de ambos: **TestAuthor011**.

## Inputs e autorização

Despacho e repetição indispensável previamente registrados pelo coordenador:
front `sql-setter-focal-execution` e repeatDecision
`setter-indispensable-missing-cause`. O registro foi somente lido.

| Objeto congelado | SHA-256 / manifest |
| --- | --- |
| Triagem FINAL JSON | `922db546b108f97fca6bbdf0c4000cd0f386228dd11b8c7bd78438916f005621` |
| Integração diagnóstica, 56.267 bytes/893 linhas | `5418d644303d8bdba3c297b4b65a7e99321107ea37e3c15745ce1bb0b53a2c9c` |
| Manifest diagnóstico | `d71c594ac387fb9de636b72406c4b2610361dc1a8ec1486172d1be8fa26766e4` |
| Parent V4, 43.509 bytes/657 linhas | `e15c07e9e53c5a1e64cf9818181ef58becba9a12cfe779a9c94bc35d1209b257` |
| Diff V4 → diagnóstico | `e590d6fa8bc67d901c63ea112961201076f029bc9220d318995b66017eadd0a9` |
| Execução SQL anterior imutável | `0bbc2089122bfa1120ea4066dd5aa3bdb79200132c495aa0b0b47a1e81d2abfd` |

Hashes, tamanhos, manifest e diff foram conferidos; o diff reconstrói o candidato
exatamente **em memória**, sem materializar/executar scripts serializados. Parent
embutido coincide com o TestV4 FINAL. As cinco fontes de produção aplicadas no
checkout coincidem com o manifest NEW `b1d00b5d…875d6ab` previamente revisto.

## Finding TEST011-FOCAL-DIAG-01 — MEDIUM

**Campo validado é relido antes de ser armazenado.** Fonte candidata
`packages/tenancy/tests/sql-executor.integration.ts:106–109,123–125,883–889`.

- `value.code` é lido três vezes: teste de tipo, regex e valor do ternário.
  `value.operator` também é relido depois do teste de whitelist.
- Um getter público pode devolver `42602` nas duas primeiras leituras e, na terceira,
  uma string não limitada ou um objeto. A verificação aprova um valor, mas o objeto
  `facts` guarda outro. No operador, a primeira leitura pode ser `strictEqual` e a
  segunda não pertencer à whitelist.
- O valor guardado é serializado por `JSON.stringify(report)` **fora** do try/catch
  de `capture`. Pode divulgar payload não permitido; um `toJSON`/getter desse objeto
  também pode lançar nessa etapa e impedir a emissão do diagnóstico original.
- O catch de capture protege getters **que lançam durante a captura**, mas não
  resolve a validação de uma leitura seguida pelo armazenamento de outra. A tipagem
  inferida como string não prova que o valor runtime guardado seja esse primitive.

**Esperado:** somente o mesmo primitive capturado e validado deve entrar no record.
**Ação delimitada:** ler cada propriedade pública uma vez em variável `unknown`
dentro do guard, validar essa variável e guardar apenas o primitive aprovado/null.
Aplicar o mesmo cuidado a query/operator/code, sem serializar objetos ou alterar
as assertions originais. É correção do coletor, não mudança de API/expected SQL.

**Limite da evidência:** contracaminho estático; não executado. Não se afirma que
pg/Drizzle deste focal produzam getters variáveis, que tenha ocorrido disclosure
ou que isso explique o PRIVATE_FAILURE anterior.

## Finding TEST011-FOCAL-DIAG-02 — MEDIUM

**O limite de oito membros e a rota numérica dependem de métodos do valor público
não validado.** Mesma fonte candidata, `114–117`.

`const entries: readonly unknown[] = value.errors` é apenas anotação de tipos.
Não há `Array.isArray` ou validação runtime equivalente antes de chamar
`entries.slice(0,8).entries()`. A propriedade pública é mutável; o retorno pode
ter implementações próprias desses métodos. Assim, não está demonstrado que:

- o iterador termine/entregue somente oito membros;
- o `index` levado para `route` seja numérico, em vez de payload arbitrário.

O limite de 12 fatos em `visit` não limita o loop externo: depois de atingido,
`visit` retorna, mas o `for…of` ainda consome o iterador. Um iterador não finito
pode impedir o retorno de capture e o cleanup; um índice não numérico pode entrar
no JSON por `route`. Um try/catch só trata throw, não comprova esses limites.

**Esperado/ação delimitada:** validar a forma do container público e percorrer no
máximo oito posições por índice numérico próprio, sem delegar o limite/índice a
`slice`/`entries` fornecidos pelo objeto observado. Rejeição/forma inválida deve
virar falha/truncamento explícito de diagnóstico, preservando o erro original.
Não se exige sandbox contra getter/callback que nunca retorna nem novo supervisor.
Não houve reprodução runtime ou alegação de defeito de pg/Drizzle.

## Restante do delta — conferido, sem novos findings

- **41 assertions do setter e quatro do ownedPool** preservadas na mesma ordem,
  com tokens/literais iguais após remover somente as chamadas de instrumentação.
  Permanecem 42602, query/params/cause/textos exatos, work0, discard true, end/remove1,
  substituição/PID, backend ausente, B exato e **quatro oracleRls** do setter.
- Oito funções não selecionadas/helper são byte-idênticas ao parent; todos os
  **20 corpos/IDs** continuam presentes. O main só chama o setter.
- Selector exige exatamente `--case SQL01-SETTER-FAULT`; a assertion ocorre antes
  de localDocker. Args ausentes/extra não iniciam fixture por esse caminho.
- Os **90 sites/linhas** de mark conferem com o próprio source. Presença de limites
  128/16/12/profundidade4 é explícita; o finding02 qualifica o limite de membros.
- Captura da rejeição precede suas assertions. Catch/rethrow conserva o mesmo erro;
  ownedPool conserva outcomes e `[primary, ...cleanup]`/ordem dos aggregates.
  As leituras de cause que lançam dentro de capture são guardadas sem substituir
  o erro propagado. Os problemas acima são riscos adicionais de record/iteração.
- Classes são fechadas e query é pretendida somente como hash/flags. Não há leitura
  nova de message/detail/stack/params/DSN/assert.actual/assert.expected para o record.
- Counters são cópias dos campos próprios; `expectedSqlstate:'42602'` não é código
  observado. `transaction-rejection` é observação esperada, não finding automático.
- complete/sqlSubsetCompleted continuam false e exit não zero mesmo em sucesso
  focal. Não se trata esse exit1 esperado como novo defeito.

## Disposição e execução

O review de privacidade/limites não foi favorável; portanto a condição para nova
admissão/execução **não foi satisfeita**. Não foi criado driver focal, snapshot,
recibo, lease ou recurso PG. Sem execução de compilers, negativos, emissão ou JS;
o feedback antigo não foi reutilizado como admissão do source5418.

Ledger no [JSON](evidence/011-setter-focal-execution.json): quatro comandos Python
de leitura/extração/hash/auditoria estática, todos exit0; geração dos records e
conferência final sem teste/checker. Nenhuma falha própria nova ou rerun. Zero TMP,
Pools, children/PGIDs, sockets, containers/redes e recursos owned a limpar.

O histórico permanece **4 IDs concluídos, setter com causa não retida e15 não
alcançados**. SQLSTATE efetivo do setter continua desconhecido. Não se autorizou
outro run nem se editou candidato/produção/expected, story, registro de coordenação
ou artefato antigo. HIGH OLD/NEW, AC3 oculto não aceito, G4/G5 e Done continuam fora
deste veredito. Memória consultada: **sim — contexto e FINALs anteriores
reaproveitados; sem MCP midtask/subagente**.
