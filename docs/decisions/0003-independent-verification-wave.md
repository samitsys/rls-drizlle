# ADR 0003 — Wave independente de verificação

Data: **04/11/2026**. Parecer técnico: **@architect**.

**Estado: favorável ao recorte abaixo, condicionado à implementação e revisão
independente.** A solicitação atual autoriza avançar o que for independente e
paralelizável. Este ADR não concede QA PASS, não encerra U01 integral, não resolve
STACK-B1/G3 e não aprova G4/G5. Sua edição é exclusivamente documental: não cria
stories, instala dependências, executa Docker ou altera outros arquivos.

## 1. Contexto, fontes e estado efetivo

- `AGENTS.md` e `.aiox-core/constitution.md`: biblioteca nova, story antes de código,
  CLI first, isolamento fail closed, Node **26.13.0** e evidência delimitada.
- [Arquitetura](../architecture.md), §§3–9: transação explícita, driver `pg` como
  candidato, sem transparência universal, separação entre contexto e conexão.
- [Sequenciamento](../planning/scope-and-sequencing.md), F12/F14/F15 e §4: U01
  diagnóstico, U02 e especificação de U10 admitem avanço independente; testes
  destrutivos dependem de harness seguro. U10 completo depende do candidato real.
- [Verificação](../planning/verification-strategy.md), §§1–3 e 5–6: ownership,
  login direto runtime, oracle independente, PostgreSQL18, gates distintos.
- [Stack](../planning/stack-validation.md): Drizzle **0.45.4** com `pg@8.23.1`
  reproduziu **70 diagnósticos upstream** em TS **7.0.2/6.0.3**. É baseline
  histórica reproduzível, não resultado de nova consulta ou execução neste ADR.
- [ADR 0002](0002-independent-core-bootstrap.md): um workspace npm explícito,
  um lock raiz, ESM/NodeNext e núcleo independente de Nest/Drizzle/pg.
- [Story 002](../stories/002-library-foundation.md): **Done**, com
  [QA PASS delimitado](../qa/gates/002-library-foundation.yml), 67 testes e os
  quatro gates repetidos pelo QA. Há fundação privada, mas **não há executor SQL,
  módulo NestJS nem garantia RLS implementada pelo pacote**.

Inspeção atual confirma README, manifests privados e ferramentas instaladas na
raiz; os trechos antigos que registram ausência desses arquivos são históricos.
Não há repositório Git informado pelo ambiente. O website permanece independente.
`/Users/satanare/RTK.md` não foi encontrado; nenhum `.env` foi lido.

A sondagem prévia informada pelo solicitante encontrou Docker Desktop ativo,
CLI `/usr/local/bin/docker`, engine **29.6.1**, imagem local
`postgres:18.6-alpine` e ferramentas PostgreSQL18 locais. **Este parecer não
reexecutou a sondagem e não conhece ainda o digest real da imagem.** Disponibilidade
informada não é PASS do harness; versões/identidade devem ser medidas no run.

## 2. Decisão — três entregas independentes, sem produto SQL

| Recorte | Entrega autorizável pela story própria | Não entrega |
| --- | --- | --- |
| U01 / story 003 | Reconfirmação e investigação reproduzível de STACK-B1 em sandbox novo, sem acesso ao DB e sem importar runtime do pacote local. | Solução presumida, integração ou compatibilidade integral. |
| U02 / story 004 | Runner CLI **privado**, TypeScript + APIs nativas Node + Docker + `psql` no container, com testes unitários e lane Docker explícita. | Driver JS, executor tenant-aware, policies do produto ou helper público. |
| U10 / story 005 | Corpus futuro especificado em formato validável por máquina, com rastreabilidade e controles negativos do próprio validador. | Implementação ou execução dos casos SQL/HTTP, exemplo de produto funcionando. |

### Alternativas para U02

| Opção | Benefício | Custo/risco e disposição |
| --- | --- | --- |
| **Node `child_process` + Docker CLI + `psql` da imagem** | Usa tooling existente e mantém o grafo TS independente de integrações; login TCP real sem driver JS. | Exige controle explícito de subprocessos, ownership e parsing de resultados. **Escolhida neste recorte privado.** |
| Biblioteca de containers + `pg` no host | Ergonomia de lifecycle/queries. | Novas dependências e antecipação da fronteira do driver, desnecessárias para provar este harness. Não escolhida. |
| PostgreSQL local existente ou URL fornecida | Evita subir container. | Risco de atingir recursos alheios, credenciais herdadas e cleanup destrutivo. **Recusada**, mesmo com `psql` local disponível. |

Não se promete desempenho, SLA ou escala de aplicação: o alvo é uma fixture
pequena, determinística, descartável e dois runs independentes. A manutenção é
interna ao repositório, sem contrato de suporte público. Deadlines são limites
operacionais explícitos do teste, não garantia de tempo do produto; seus valores
concretos devem constar na story/runner e na evidência, não ser inferidos deste ADR.

## 3. U01 — reproduzir o blocker sem contaminar a fundação

1. Reconfirmar registry/dist-tags com URL, UTC e respostas preservadas para as
   últimas estáveis de NestJS/Drizzle e versões concretas do compilador/driver.
   Registrar separadamente versões descobertas e versões efetivamente testadas;
   `latest` não pode continuar como seletor flutuante no run reproduzível.
2. Criar sandbox novo fora da árvore do workspace, sem symlink/import de
   `packages/tenancy/src` ou `dist`. Ambiente npm permitido explicitamente, HOME,
   cache e configs user/global vazios distintos próprios, sem tokens pessoais.
   Manter manifest/lock/configs/fixtures e hashes suficientes para reconstrução.
3. Executar no Node **26.13.0** o import mínimo público do adapter, a fixture
   candidata strict e seus controles negativos. `strict:true`,
   `skipLibCheck:false`, ESM/NodeNext; separar diagnósticos locais/upstream sem
   remover nenhum do resultado integral. Compilação esperadamente falha pode
   validar a **reprodução**, nunca ser relatada como compatibilidade aprovada.
4. Preservar comandos, exits, stdout/stderr sanitizados, grafo resolvido e todas
   as diferenças frente ao histórico. Não exigir exatamente 70 erros se a versão
   estável mudou; explicar a mudança, sem reclassificar falha integral em sucesso.
5. Se o upstream estável corrigiu o problema, exigir exit 0 integral para o probe
   e controles negativos ainda eficazes. Isso permite propor nova avaliação de
   G3, **não** aprová-lo automaticamente: biblioteca integrada e consumidor real
   permanecem ausentes deste recorte.

Não há banco, pool conectado, HTTP ou runtime local da biblioteca neste spike.
Não alterar root lock/manifests, exports ou dependências do pacote. Não instalar
drivers de outros bancos, adotar RC/downgrade, shims, `any` que apague inferência,
`skipLibCheck`, patch de `.d.ts` ou exclusão de diagnósticos como solução.
Publicação de issue/PR upstream exige autorização própria; o relatório local não.

## 4. U02 — fronteira privada do runner

### 4.1 Localização, execução e dependências

Manter módulos do harness em `packages/tenancy/tests/harness/`, fora de `src/` e
do build distribuível. Testes unitários descobertos pelo gate atual podem ficar
em `packages/tenancy/tests/harness.test.ts`. O entrypoint Docker deve ser privado,
compilado e invocado explicitamente; não ser uma suíte top-level `.test.ts`
descoberta pelo `npm test` padrão. São caminhos de implementação propostos, não
arquivos criados por este ADR.

Usar ESM/NodeNext, compilação estrita e ferramentas existentes. Nenhum import,
inclusive de tipos ou transitivo, de NestJS, Drizzle ou `pg`. Nenhuma dependência
de runtime nova, pacote de workspace novo, `bin`, `/testing`, export público ou
SQL executor de produto. Pequenas funções privadas de chamada Docker/`psql` não
constituem um adapter universal nem uma API para consumidores fornecerem SQL.

Composição mínima:

```text
CLI privado / testes unitários
  -> lifecycle e registro privado do run
  -> subprocessos Docker com argv explícito e ambiente permitido
  -> imagem local resolvida -> rede nova -> container novo -> readiness
  -> setup/seed admin -> login app TCP -> smoke -> oracle admin independente
  -> finally: remoção verificada somente dos recursos deste run
```

Usar subprocessos assíncronos, `shell:false` e executável conhecido; não concatenar
shell/SQL com inputs externos. Controlar duração, encerramento e tamanho de saída
dos filhos. Não usar subprocesso síncrono bloqueante no caminho que precisa reagir
a cancelamento. Payload SQL de fixtures é fechado e próprio, enviado por stdin;
identificadores gerados usam gramática restrita. Não oferecer modo `--url`,
`--target`, container/rede preexistente ou executor de script arbitrário.

### 4.2 Ambiente e aquisição de recursos

1. **Não aceitar nem aproveitar configuração externa de DB.** Não ler `.env`;
   `DATABASE_URL`, `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGSERVICE*`,
   `PGOPTIONS` e equivalentes herdados nunca escolhem alvo ou sessão. Configuração
   de target explícita não suportada é erro de uso antes de qualquer efeito.
2. Construir o ambiente de cada child por allowlist, não por spread de
   `process.env`. Remover também overrides Docker remotos e wrappers de runtime
   (`DOCKER_HOST`, `DOCKER_CONTEXT`, `NODE_OPTIONS`, preload etc.). Fixar e verificar
   endpoint/context local do Desktop; fornecer apenas o mínimo necessário para
   alcançá-lo, sem herdar configuração de registry/credenciais pessoais. Se não
   for possível provar acesso ao daemon local esperado, falhar antes de criar.
3. Resolver **a imagem local já disponível**, registrando tag, image ID/digest
   SHA-256 real, RepoDigests quando disponíveis, plataforma e versão do servidor.
   Fixar criação ao ID/digest observado, não reler tag mutável. Não inventar
   RepoDigest se ausente: distinguir content ID local de digest de registry.
   Usar política sem pull implícito; imagem ausente é falha explícita nesta lane.
   Aquisição remota posterior exige ação separada, não fallback silencioso.
4. Gerar token aleatório forte por run, nomes novos e labels de owner/run em
   **container e rede**. Registrar intenção de criação e IDs retornados antes da
   próxima fase. Não adotar recurso encontrado por nome. Labels são verificação
   operacional, não defesa contra administrador host/Docker hostil.
5. Criar rede nova exclusiva e container novo nessa rede; publicar PostgreSQL
   somente em **127.0.0.1 com porta atribuída dinamicamente**. Obter porta/ID por
   inspect do recurso criado, nunca por URL do usuário ou porta fixa presumida.
   Não conectar serviços/bancos existentes à rede do run.
6. Dados em **tmpfs**, sem bind mounts, sockets do host ou volumes persistentes.
   Cobrir o diretório efetivo de dados/VOLUME da imagem PostgreSQL18; não herdar
   receita de PG17 que produza volume anônimo por engano. Inspect deve comprovar
   tmpfs no destino correto, zero mounts de tipo `bind`/`volume`, labels, imagem,
   rede e publicação loopback antes de iniciar setup. Se necessário, criar e
   inspecionar antes de start; violação aborta o run e aciona cleanup restrito.

### 4.3 Ownership é pré-condição de queries e cleanup

O runner mantém um registro privado dos recursos emitidos por ele. Antes de
setup/seed/smoke/oracle e antes de cada remoção, confere por ID os labels com o
token aleatório, a identidade esperada e a associação container/rede. Divergência,
resposta ambígua ou recurso desconhecido impede query/DDL/DML **e remoção**.

Se a criação teve efeito mas sua resposta se perdeu, a reconciliação só pode
localizar o recurso pela intenção registrada, nome exclusivo e labels exatos
deste run, conferindo todos antes de adotá-lo para cleanup. Nunca usar busca
genérica por prefixo, remover todos os containers ou executar prune. Manter a
evidência do recurso não reconciliado e falhar, em vez de apagar algo incerto.

As negative fixtures de recurso não-owned devem usar respostas/subprocessos
controlados nos unitários. Verificar **zero comandos mutantes e zero queries** ao
alvo recusado; nenhuma necessidade de tocar um container alheio para demonstrar
recusa. A lane real pode provar isolamento usando somente seus próprios runs.

### 4.4 Readiness, roles, conexão e oracle

- Readiness tem deadline monotônico e tentativas limitadas/canceláveis. Sinal de
  processo/container vivo ou `pg_isready` isolado não basta: exigir query bem-sucedida
  ao servidor esperado, depois validar setup e login app. Backoff de polling é
  permitido, mas `sleep N` nunca é oracle de prontidão, ordem ou concorrência.
- `psql` vem da própria imagem. Invocação não interativa, sem startup files
  (`-X`), com parada em erro SQL (`ON_ERROR_STOP`), saída estruturada e exit
  conferido. Sem depender de `psql` local ou configuração de usuário do host.
- Setup/seed usa credencial administrativa sintética e conexão segregada. Cria
  role app **LOGIN, NOSUPERUSER, NOBYPASSRLS**, sem ownership/membership capaz de
  recuperar privilégios e sem grants administrativos. O smoke conecta **diretamente
  por TCP como app**, por exemplo `psql -h 127.0.0.1 -U <app>` dentro do container;
  não usa socket como admin seguido de `SET ROLE`. Confirmar autenticação TCP
  configurada, `session_user = current_user = app`, database e privilégios reais.
- A porta publicada loopback é inspecionada e registrada; essa escolha de `psql`
  interno testa TCP do servidor, **não o caminho de rede de um driver no host**.
  Credenciais/endpoints nunca são aceitos externamente nem publicados como API.
- Dataset de fixture pequeno, conhecido e não vazio, com identidades A/B/C e
  sentinelas próprias por run. Seed esperado é definido independentemente do
  resultado lido. Oracle admin faz leitura completa e compara tuplas/identidades
  e cardinalidade exatas, com parsing estrito; erro, saída vazia/truncada ou campos
  ausentes não equivalem a conjunto vazio válido. Não usar apenas contagem de
  linhas visíveis pela role app.
- Exigir contraprova: alterar deliberadamente o dataset **owned** para um estado
  inválido, como linha extra de tenant/sentinela inesperado, e demonstrar rejeição
  do oracle. Guardar o desvio esperado e a detecção; só esse teste negativo
  explicitamente esperado passa por detectar a falha. Um run normal inválido
  retorna falha, sem inversão global de status ou `catch` que o transforme em verde.

O smoke pode usar tabela e grants mínimos de fixture sem policy tenant-scoped.
Não implementar GUC, executor transacional ou suíte RLS para completar U02.
Eventual leitura app de A/B nessa fixture **não é vazamento da biblioteca**, pois
não há produto SQL protegendo-a nem claim de isolamento nesse smoke. Oracle,
ownership e conexão são o objeto da prova, não `SQL-01…10` ou G4.

### 4.5 Falhas, sinais e teardown

Instalar handlers de SIGINT/SIGTERM antes da primeira aquisição e envolver **todo
o setup** em `try/finally`. Ao cancelar, impedir novas fases, encerrar/aguardar
filhos, executar cleanup idempotente e só então finalizar com status não zero
(convencionalmente 130/143). Não chamar `process.exit()` antes de aguardar teardown.
Handlers temporários são removidos ao terminar; um run não encerra recursos do outro.

Cleanup remove container próprio e depois rede própria, com deadlines e nova
verificação de ownership; confirma ausência dos IDs. Preservar erro primário e
erro de cleanup quando ambos ocorrerem. **Cleanup incompleto falha o gate**, mesmo
quando smoke/oracle passaram. Falha parcial de setup, start/readiness, query,
parsing, timeout ou cancelamento segue a mesma regra. Se ownership não puder ser
confirmado, não remover por suposição: reportar IDs seguros e falhar.

Não prometer cleanup em SIGKILL, crash do host ou daemon inacessível. Registrar
recurso residual verificável para remediação explícita; não introduzir coletor
global de órfãos ou remoção de runs anteriores nesta wave. Senhas/URLs, SQL com
valores e env bruto não entram em logs; canários devem exercitar erros e sinais.

## 5. U10 — corpus validável não é implementação dos cenários

Manter IDs existentes `AUTH/CTX/SQL/TX/ROLE/DI/CACHE/HTTP/TYPE/PACK` da estratégia
de verificação e joins exatos dos IDs das matrizes, sem renumeração silenciosa.
Formato estruturado simples e versionado, validável com Node/TS já disponíveis,
sem framework de schema novo. Cada caso especifica:

- ID estável, fonte/capacidade/melhoria e risco pertinente;
- pré-condições, fixture/role, ação e resultado observável, incluindo negativo;
- lane necessária, dependências/bloqueios e limites de claim;
- estado separado entre `specified`, `blocked` e `executed`, com comando,
  versões, resultado e evidência obrigatórios **somente quando executado**.

O validador testa integridade do corpus: IDs duplicados/desconhecidos, joins
faltantes, lacunas na matriz mínima e claim executado sem evidência devem falhar.
Fixtures negativas validam o validador, não auth, SQL ou HTTP. Todos os cenários
futuros começam especificados/bloqueados; nenhum comando fictício, placeholder
PASS, skip ou teste que apenas confira texto pode ser contado como execução.

Reutilizar como evidência somente os casos efetivamente cobertos pela story 002,
com limite **unitário interno** e referência ao gate; não estender AUTH/CTX ao
executor/HTTP. Preparar o exemplo futuro por pré-condições e passos, sem mock de
executor público nem app HTTP que aparente produto funcional. O corpus completo
continua dependente de U07/U08/U09 para evidência final e exemplo real.

## 6. Dependências refinadas e paralelização

```text
story 002 Done + contratos existentes
  +-> U01 diagnóstico/reconfirmação em sandbox (003)
  +-> U02 harness privado sem integrações (004)
  +-> U10 especificação/validador do corpus (005)

U02 verificado -> quaisquer futuros probes DB destrutivos
U01 compatibilidade integral + contratos U04 + core -> U05 integrado
U02 + U04 + U05 + U06 + candidato U08 -> U09
U07 + U08 + U09 -> U10 evidência/exemplo final
```

Esse é ajuste **pontual de granularidade**, não remoção das arestas do plano:
U02 não necessita importar o conjunto ORM de U01; U10 especificação não exige U01
resolvida, desde que registre as versões candidatas e blockers. U01 com DB ainda
espera U02. Nenhuma dependência de implementação integrada U04–U09 é dispensada.
G3 bloqueado não impede harness e corpus independentes; esses não desbloqueiam G3.

File ownership para implementação paralela deve permanecer disjunto: 003 em
instrumentação/evidências do spike, 004 em harness/testes/scripts privados, 005 em
corpus/validador/documentação próprios. Alterações comuns de README, scripts ou
configs de testes precisam de um único responsável e integração serial. SM prepara
stories 003/004/005; este ADR não as cria ou altera, nem modifica seus estados.

Manter distribuição, workspace único, **root manifest/lock e exports inalterados**.
Se U02 precisar de scripts, podem ser scripts privados do pacote existente, sem
novos peers/dependencies e sem regenerar lock. `npm test` raiz mantém os unitários
atuais e adiciona testes unitários reais do harness, sem exigir daemon. Lane Docker
é comando separado explícito, por exemplo
`npm run test:docker --workspace=packages/tenancy`, com compilação estrita antes
de executar o CLI privado. Docker/imagem/daemon indisponível = **falha dessa lane**,
não skip, sucesso parcial ou retorno zero por ambiente ausente.

Não executar compilação/limpeza concorrentes sobre `.test-dist`: serializar gates
que usam esse destino. Os dois runs Docker podem ocorrer simultaneamente a partir
da mesma saída já compilada, cada um com rede/container/token/dataset próprios.
Paralelismo de trabalho não autoriza corrida em lock, outputs ou recursos de DB.

## 7. Critérios de verificação e fronteira da próxima decisão

Antes do aceite das respectivas stories, exigir evidências reais de:

- U01: sandbox/config/lock/versões/diagnósticos íntegros; separar reprodução do
  blocker de solução; nenhuma mudança de runtime/exports do pacote.
- U02 unitários: recusa de target externo/não-owned sem query ou mutação,
  ambiente sanitizado, limites de subprocessos, setup parcial, cleanup idempotente,
  falha de cleanup bloqueante e redaction com canários.
- U02 Docker: dois runs com sobreposição comprovada por barreira/evento e IDs
  distintos; seed e oracle não vazios; login TCP app real; contraprova de dataset
  inválido detectada; deadlines e todos os recursos removidos. Exercitar falha
  após aquisição e SIGINT/SIGTERM em subprocesso controlado, conferindo cleanup;
  mocks sozinhos não comprovam remoção efetiva no Docker.
- U10: validador e seus negativos passam/falham como esperado, com joins completos
  e estados honestos; nenhum caso SQL/HTTP futuro apresentado como executado.
- Gates raiz `lint`, `typecheck`, `test`, `build` no Node26.13.0 e lane Docker
  separada, comandos/exits/versões/IDs/digests registrados; zero skips disfarçados.
  Revisão QA própria, checklist e file list de cada story atualizados pelo owner.

Adicionar futuramente `pg`, Nest ou Drizzle ao pacote/grafo exige decisão e story
próprias, versões estáveis reconferidas, tratamento explícito de STACK-B1 e teste
estrito real. A direção D05/D11 continua candidata; `psql` não prova API de Pool,
lease, `release(true)`, pool reuse, inferência Drizzle ou lifecycle transacional.
Não desenhar agora abstração genérica de driver, pools intercambiáveis ou callbacks
públicos para essa ponte. Produto SQL/HTTP, policy/GUC, cancelamento SQL, pacote
instalado e suporte continuam sujeitos aos seus contratos e G3/G4/G5 completos.

## Verificação desta edição

Leitura das fontes, manifests, configuração/runner de testes e gate 002; decisão
documental somente. Consulta de memória sem resultados pertinentes. Não houve
instalação, acesso a DB, criação de recursos Docker, pull, execução dos probes ou
quality gates; esses comandos gerariam outputs fora do único arquivo autorizado.
Nenhum resultado de implementação, aprovação humana ou QA novo é declarado.

Checagem estática read-only com Python: **PASS_DOCUMENTARY_ONLY**, sete links
locais existentes, fences balanceadas e ausência de whitespace final.
