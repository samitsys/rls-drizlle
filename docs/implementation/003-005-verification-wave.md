# Wave 003–005 — verificação independente da integração ORM

Data: 2026-11-04. Coordenação: Orion (`@aiox-master`). Solicitação direta do
usuário: avançar a próxima etapa e executar em paralelo o que for possível.

## Baseline e escopo

- Story 002: Done, QA PASS, 67 testes. Seus arquivos de produção não serão
  alterados nesta wave. Não significa U03 integrado ou G3/G4/G5 aprovados.
- U01: reconfirmar a stack estável e investigar o blocker com fixture estrita em
  sandbox separado. Nenhuma alteração em dependências da biblioteca.
- U02: harness PostgreSQL descartável e privado, com prova própria de ownership,
  cleanup e oracle. Não implementar executor Drizzle ou policies de produto.
- U10: corpus rastreável de casos futuros e verificação de integridade; distinguir
  especificação, teste unitário, integração e evidência de consumidor instalado.
- U08 adicional não entra nesta wave; evitar ampliar escopo ou concorrer por
  manifesto, lock e exports sem necessidade.

## Partição e sequência

1. `@architect`: decisão pontual em `docs/decisions/0003-independent-verification-wave.md`.
2. `@sm/@po`: stories 003, 004 e 005 com critérios e ownership disjunto.
3. Após preparação/validação: workers especializados independentes para cada story.
   Apenas 004 pode editar os scripts de `packages/tenancy/package.json`; ninguém
   altera o lock, manifests raiz, exports ou código de produção da story 002.
4. Fan-in: conferir partição, gates raiz e lane PostgreSQL explicitamente separados.
   Não executar simultaneamente comandos que limpem o mesmo `dist`/`.test-dist`.
5. QA independente dos executores verifica as entregas e atualiza os lifecycle
   states. O coordenador não concede PASS a si mesmo.

O planejamento mecânico usa os módulos locais AIOX; não há executável `aiox` no
PATH nem `bin/aiox.js` neste checkout. Não instalar CLI para aparentar execução de
um comando ausente. Qualquer uso do dispatcher automático deve respeitar seu
preflight de story, intent e orçamento; ausência de configuração não autoriza
contornar a governança.

Para os dispatches desta sessão, teto de governança declarado: **US$ 5**, passado
explicitamente ao preflight local, sem alterar configuração global ou contratar
serviços. Dispatch limitado a três workers de entrega e revisão independente,
sem loop de modelos automático. O preflight valida orçamento declarado, vínculo
da story e intent; não mede cobrança real da API, que não é exposta ao coordenador.
Não reportar esse número como custo realizado ou limite de faturamento comprovado.

## Segurança operacional

Docker foi consultado somente para capabilities: daemon disponível e imagem local
`postgres:18.6-alpine`, com digest observado
`sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5`.
Isso não é prova de execução do harness. Containers, networks e dados existentes
não são alvos de testes ou cleanup. Sem `.env`, URLs externas, host mounts ou
credenciais reais; sem pull necessário para a imagem já disponível.

Preservação pré-wave: `evidence/003-005-wave-baseline.json`. Não há Git;
hashes cobrem somente os paths explicitamente listados, não um diff integral.
Nenhum push, PR, publicação, alteração remota ou patch de dependência está autorizado.

## Resultado

**Concluída nos três recortes delimitados**, com QA PASS independente das stories
003/004/005. O histórico abaixo registra preparação, falhas e revisões intermediárias;
não são o estado final vigente. G3 continua BLOCKED; G4/G5 não aprovados.

Histórico inicial da execução:

- Stories 003/004/005 preparadas como Ready; ADR 0003 favorável ao recorte.
- Planner local calculou **um batch com três stories e ownership disjunto**.
- `sdc verify validate --mark` e preflight de story/intent/orçamento passaram para
  as três. Próxima fase mecânica: develop. Estado local em `.aiox/sdc/` e
  `.aiox/waves/verification-003-005/`.
- Primeiro preflight recusou o texto Markdown do campo Status. Apenas a
  apresentação do estado já Ready foi normalizada; o parser de governança não
  foi modificado nem contornado. Falha preservada em
  `evidence/003-005-wave-preflight-initial.json`; comandos completos da repetição
  bem-sucedida em `evidence/003-005-wave-preflight.json`.
- Três workers especializados iniciados com os payloads exatos preservados em
  `.aiox/waves/verification-003-005/dispatch/`, sem seleção arbitrária de modelos.
  003 usa somente sandbox; 004 é único responsável pelas saídas de compilação
  compartilhadas durante desenvolvimento; 005 valida em ambiente separado.

Registrar resultados efetivos e links de QA após o fan-in; não converter
existência de código, mocks ou corpus em garantia SQL/RLS.

### Entrega parcial — 003

Worker 003 concluiu desenvolvimento em InReview. Relatório:
`003-stack-revalidation.md`. Registry reconfirmou Nest12.3.3, Drizzle0.45.4,
pg8.23.1 e TS7.0.2. Install e ci normais/engine-strict passaram; import mínimo e
candidata reproduziram os mesmos 70 diagnósticos upstream/zero locais. Nest
isolado compilou; controles negativos funcionaram. **G3 permanece BLOCKED**.
Nenhuma correção estável foi encontrada ou alteração de dependência efetuada.

`sdc verify develop --mark` e preflight review passaram para 003, registrados em
`evidence/003-review-preflight.json`. QA independente iniciou revisão documental
sem executar gates compartilhados; decisão final aguarda fan-in. Workers 004/005
continuam com seus próprios arquivos. Não há ainda gate QA novo aprovado.

### Entrega parcial — 005 e revisão preliminar

005 foi entregue em InReview: corpus com 34 IDs indexados, 15 casos detalhados,
19 adiamentos explícitos e estados 6 specified / 9 blocked / 0 executed. Os 68
testes focais de integridade passaram em sandbox exclusivo, sem limpar outputs
compartilhados; não são testes SQL/HTTP/PACK. Relatório:
`005-verification-corpus.md`. `sdc verify develop --mark` e preflight review
passaram, registrados em `evidence/005-review-preflight.json`.

QA iniciou revisão preliminar de 005 enquanto 004 continua seu desenvolvimento.
A revisão preliminar de 003 confirmou diagnósticos/negativos/hashes; apontou uma
ressalva documental low sobre ambiente observado, tratada pelo executor sem
modificar os snapshots. Nenhum gate final, Done ou suporte novo foi concedido.
Os gates raiz e a revisão do harness aguardam o fan-in serializado.

### Fan-in de regressão e triagem operacional — 004

Os quatro gates raiz foram repetidos **sequencialmente pelo coordenador**, no
Node26.13.0 com ambiente npm isolado: todos exit0, **170 testes passaram**, zero
fail/cancelled/skipped/todo. Evidência integral:
`evidence/003-005-wave-fan-in.json`. Inputs ficaram inalterados durante os gates;
os 13 paths protegidos da baseline continuam preservados. O total contém 67
testes anteriores + 68 de integridade do corpus + 35 unitários do harness; não
representa 170 provas SQL/RLS. QA recebeu a evidência para finalizar 003/005.

004 foi entregue em InReview com seus testes atuais verdes, mas bloqueio
operacional explícito: IDs não retidos nas primeiras tentativas podem ter deixado
recursos próprios. Discovery do coordenador **somente read-only**, com owner
exato, encontrou três pares de container/rede compatíveis com horários, labels,
imagem, mounts e rede dos runs falhos. Evidência sem tokens/senhas:
`evidence/004-harness-residual-discovery.json`.

O executor004 recebeu autorização restrita para revalidar e remover **somente os
seis IDs exatos** identificados, sem SQL, busca por prefixo, adoção automática de
órfãos ou remoção ampla. Remediação/ausência ainda aguardam evidência; nenhum
PASS do harness ou G3/G4/G5 foi atribuído pelo coordenador. Os comandos de
compilação/teste estão reservados ao QA até seu retorno; a remediação não os usa.

### Decisões intermediárias de QA e remediação

- **003: PASS / Done**, somente investigação U01. Gate:
  `../qa/gates/003-stack-revalidation.yml`; DOC-003-01 resolvido. Não confundir
  conclusão da investigação com G3: os 70 diagnósticos upstream permanecem.
- **005: FAIL / InProgress**, por dois negativos aceitos indevidamente pelo
  validator: join com destino inexistente misturado a válidos e substituição de
  detalhe core obrigatório por caso HTTP planned. O corpus atual não foi considerado
  corrompido; os oracles de integridade precisam detectar essas regressões. Gate:
  `../qa/gates/005-verification-corpus.yml`. Executor005 recebeu os dois findings e
  corrige em sandbox isolado, sem autoaprovação ou mudanças nos dados-fonte.
- **004: resíduos conhecidos remediados**, somente três pares/seis IDs exatos,
  ausência final comprovada em `evidence/004-harness-residual-remediation.json`.
  Os eventos antigos já não estavam retidos; essa limitação e todas as falhas
  permanecem registradas. Nenhum recurso adicional removido. AC5 implementado pelo
  executor, mas revisão independente da story ainda pendente.

QA004 e correção005 seguem em paralelo, sem compartilhar outputs de compilação.
Preflights e verificações de fase:
`evidence/004-review-005-fixes-preflight.json`. O QA tem exclusividade temporária
dos outputs compartilhados e pode repetir a lane Docker própria. Nenhum PASS
foi atribuído pelo coordenador às implementações ainda sob revisão/correção.

### Correções 005 entregues para revalidação

005 voltou a InReview sem autoaprovação. O executor adicionou regressões antes
da correção: 77 testes focais, dos quais oito falharam pelos dois findings; depois
da correção passaram **77/77**, com lint/compilação estrita focais exit0. Os novos
negativos cobrem destinos inválidos misturados a válidos e substituição de cada
um dos seis detalhes core; controle positivo admite detalhe HTTP planned adicional
quando o core obrigatório é mantido. Corpus e fontes independentes não mudaram.

Evidências: `evidence/005-corpus-qa-fixes-validation.json` e
`evidence/005-corpus-qa-fixes-gates.json`. Os 170 testes do fan-in anterior são
históricos: regressão raiz atual e re-review005 ainda precisam ser executados,
depois de liberar os outputs reservados à revisão004. O gate FAIL permanece
histórico até decisão independente atualizada; G3 segue BLOCKED.

### 004 aprovado e re-review005 liberado

**004: PASS / Done**, após QA independente de código, unitários e PostgreSQL real.
O QA repetiu quatro gates com **179 testes**, a lane com negativos1/130/143 e dois
probes de sinais durante setup. Sete pares novos tiveram cleanup/ausência própria
confirmados; os seis IDs históricos conhecidos também estão ausentes. Falhas e
limites históricos continuam preservados. Gate e prova:
`../qa/gates/004-disposable-postgres-harness.yml` e
`../qa/004-disposable-postgres-harness-verification.md`. Não é G4/RLS de produto.

Coordenador repetiu novamente os quatro gates sequenciais após correções005:
todos exit0, **179 testes passaram**, sem fail/cancelled/skipped/todo. Evidência:
`evidence/003-005-wave-fan-in-final.json`, com 17 inputs estáveis e 13 preservações.

O primeiro `sdc verify apply_qa_fixes` de005 recusou InReview: o coordenador havia
solicitado handoff antes da verificação que exige InProgress. A falha foi preservada
em `evidence/005-rereview-preflight.json`; fluxo interrompido e usuário consultado.
Usuário autorizou **corrigir e continuar**. Apenas transição administrativa foi
restaurada, fase verificada com sucesso e handoff feito na ordem correta, sem
alterar regras/código/QA para neutralizar o gate. Provas:
`evidence/005-apply-fixes-recovered.json` e
`evidence/005-rereview-preflight-recovered.json`.

Re-review005 independente em execução; seu FAIL anterior não recebe autoaprovação
pelo coordenador. 003/004 permanecem aprovados em seus recortes; G3 BLOCKED.

### Fechamento vigente — 005 e wave

**005: PASS / Done**, por re-review independente. TEST-005-01/02 fechados, sem
findings abertos; o driver original do QA confirmou 13/13 expectativas, incluindo
os dois negativos agora recusados. Probes extras mantêm a aceitação de HTTP planned
adicional válido com core preservado. QA recompilou/reexecutou 77 testes focais e
auditou separadamente o fan-in final de 179 testes. FAIL anterior preservado em
snapshot textual integral, sem alteração retroativa das provas do executor.

Gate: `../qa/gates/005-verification-corpus.yml`.
Prova: `../qa/evidence/005-rereview.md`.
O coordenador conferiu checklist15/15, File List15/15, hashes dos 17 inputs finais
e digest da story, sem modificar seus bytes aprovados. As fases review/close foram
verificadas mecanicamente; estado SDC005: **completed**. Registro:
`evidence/005-finalization.json`.

As três stories da wave têm QA PASS em seus respectivos recortes. Nenhum executor
SQL, policy RLS de produto, módulo Nest, consumidor instalado ou suporte integrado
foi criado/aprovado por extensão. Próxima etapa de produto não iniciada;
STACK-B1/G3 e demais pré-requisitos permanecem explícitos. Sem push/publicação.
