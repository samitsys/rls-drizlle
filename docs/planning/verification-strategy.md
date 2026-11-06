# Estratégia de verificação e gates — Etapa 2

## Política vigente — ponte das stories 007/008

O [ADR 0004](../decisions/0004-drizzle-rc5-target.md) e a
[compatibilidade](../compatibility.md) passam a reger o alvo: decisão explícita do
usuário por **Drizzle 1.0.0-rc.5 exato** para desenvolvimento/integração, não apenas
spike. É prerelease. NestJS segue latest estável (12.3.3 na observação 006), Node
26.13.0, TypeScript rigoroso, `strict: true` e `skipLibCheck: false` obrigatórios.
Sem range/dist-tag flutuante ou troca automática por outra RC/beta/estável:
mudanças futuras exigem decisão explícita e validação; avaliar estáveis sem suporte
presumido. O pin não é instalado no core independente nesta story documental.

**O corpo abaixo é baseline histórica da Etapa 2**, inclusive latest estável
Drizzle em §§5/6 e ausência então registrada de manifesto raiz. Para a execução
vigente, o [ADR 0005](../decisions/0005-g3-known-types-waiver.md) registra o aceite
“considero como aceitavel, remova o bloqueio”: **G3 — waiver parcial dos três
TS2307; demais verificações PENDING e obrigatórias**. Apenas as três tuplas exatas
path/posição/código/mensagem de 006 no pin RC.5 deixam de impedir avançar a
implementação integrada em story própria, sem G3 integral aprovado. Inferência,
controles negativos, engines, build/exports, biblioteca integrada e consumidor
estrito continuam por validar. Futuro type gate deve separar os diagnósticos
aceitos, os demais diagnósticos e o **exit nativo não zero** do compilador quando
presentes; nunca dizer que tsc passou ou converter a falha em falso exit 0.
006 permanece FAIL/exit 1 (três upstream / zero locais nos mínimos/adapted-v2).
Novos diagnósticos/locais diferentes bloqueiam; os 70 erros 0.45.4 não estão aceitos.
Não é correção técnica ou suporte. **G4/G5 sem waiver**.
Install/ci e runtime/SQL gerado sem DB não são compilação aprovada.
Não se autoriza mysql2, patch/shim/supressão ou relaxamento de tipagem.
Em §3, SQL-09/TYPE-01 e CACHE-01 mantêm aceites de segurança/inferência, agora com
RQB v2 proposto: `defineRelations`, `drizzle({ client, relations })` e generics
`NodePgDatabase<TRelations>`/`NodePgTransaction<TRelations>` públicos, conforme
006/arquitetura. Não são API implementada nem testes SQL/HTTP executados.
G4/G5, suporte, RLS e distribuição não são liberados por esta ponte ou build do core.
Só se substituem a política anterior e a restrição de 006 a probe, sem modificar
história, snapshots, matrizes, corpus ou os demais pré-requisitos dos gates.

Status: plano técnico, não testes já aprovados da biblioteca. Data: 04/11/2026.
As fontes de requisitos são `AGENTS.md` e as matrizes da Etapa 1; a arquitetura
consolidada está em [architecture.md](../architecture.md).

## 1. Separação entre evidências

| Camada | O que pode comprovar | O que não comprova |
| --- | --- | --- |
| Análise documental | Requisitos, APIs upstream e limites conhecidos. | Execução ou isolamento real. |
| Probes upstream descartáveis | Viabilidade de uma combinação e semântica concreta de driver/ORM/DB. | Implementação, autenticação ou suporte da futura biblioteca. |
| Unitários da biblioteca | Validações, decisões de controle e erros determinísticos. | Aplicação real de policies ou conexão efetiva. |
| Integração PostgreSQL | Isolamento por role, policy, conexão e operações exercitadas. | Fluxo HTTP, brokers ou todas as versões de servidor/driver. |
| E2E consumidor NestJS | Ordem real de auth, contexto, DI e acesso DB no adapter testado. | Outros adapters/transportes ou instalação externa por si só. |
| Artefato instalado | Build, tipos, exports, bin e dependências do tarball efetivo. | Segurança de caminhos não exercitados nesse consumidor. |

Os probes desta Etapa 2 não serão somados à futura suíte como se fossem testes
do produto. Aprovação documental e suporte de runtime são estados diferentes.

## 2. Harness seguro obrigatório

1. Criar sandbox, container e rede novos por execução, com identificador aleatório
   e ownership explícito. Nunca reutilizar database, volume, Redis ou broker alheio.
2. Construir o endpoint a partir do recurso criado pelo runner; não aceitar
   `DATABASE_URL`, `.env` ou credenciais herdadas como fallback.
3. Usar credenciais sintéticas, conexão direta como role runtime não privilegiada e
   uma conexão administrativa exclusiva de seed/setup; não testar apenas `SET ROLE`
   a partir de um superuser como prova da role runtime.
4. Publicar portas apenas em loopback; não montar código, sockets ou dados do host
   no servidor PostgreSQL. Fixar versão e registrar digest da imagem realmente usada.
5. Recusar destino não reconhecido ANTES de DDL/seed. Provar essa recusa com teste
   negativo sem executar operações destrutivas no destino recusado.
6. Cleanup em `finally`, restrito aos IDs e labels criados pela execução. Falha de
   cleanup é falha do harness, não um resultado silenciosamente aprovado.
7. Logs nunca contêm URLs reais, tokens, principal completo ou mensagens SQL com
   valores privados. Credenciais da fixture são públicas e não reutilizáveis fora
   do ambiente descartável.

## 3. Matriz mínima de testes do núcleo

Todos os casos abaixo são aceites para implementação futura, exceto quando um
relatório vinculado declarar explicitamente um probe upstream executado.

| IDs | Cenário | Resultado exigido |
| --- | --- | --- |
| AUTH-01 | Principal ausente/não verificado, authorizer ausente ou negação. | Falha antes de callback e aquisição de conexão; nenhum tenant autorizado por default. |
| AUTH-02 | Authorizer sync throw, async reject e retorno inválido/vazio. | Fail closed; sem callback, GUC ou erro com dados sensíveis. |
| AUTH-03 | Tenant canônico retornado pelo authorizer difere do candidato. | Somente identidade canônica validada entra no contexto/SQL; decisão é da aplicação. |
| AUTH-04 | Header duplicado, JWT forjado/expirado, Host/path manipulados e membership ausente. | E2E da aplicação recusa acesso; extractor isolado não conta como autenticação. |
| CTX-01 | A/B simultâneos, fronteira de ingresso e stores independentes. | Sem contexto herdado de outro ingresso; identidade estável no scope. |
| CTX-02 | Sucesso, throw/reject e descendente que tenta nova operação após fechamento. | Contexto anterior restaurado; operações novas pelo executor recusadas no scope encerrado. Não alegar revogação de handles nativos. |
| CTX-03 | Reentrada da API principal, mesmo tenant e A→B, inclusive durante authorizing. | Erro explícito antes de autorizar/abrir nova transação; nenhum fallback para segundo client ou recursão do authorizer. |
| SQL-01 | Configuração LOCAL, chave e valor parametrizados. | Preflight e setter aguardados no mesmo client/PID antes de callback; falha em qualquer um impede callback. |
| SQL-02 | Ausência, string vazia e valor inválido no setting. | API recusa ausência; DB não expõe linhas sem contexto. Documentar zero rows versus erro. |
| SQL-03 | SELECT A/B com fixtures conhecidas e não vazias. | Cada tenant vê exatamente suas linhas, não apenas um conjunto sem linhas estranhas. |
| SQL-04 | INSERT próprio/cruzado/sem tenant, bulk misto. | Campo explícito requerido; WITH CHECK recusa cruzamento; lote falha atomicamente. |
| SQL-05 | UPDATE próprio/cruzado e troca tenant_id. | Somente linhas próprias alteradas; mudança cross-tenant recusada. |
| SQL-06 | DELETE próprio/cruzado e RETURNING. | Somente linhas permitidas são removidas/retornadas. |
| SQL-07 | Upsert, conflitos e unicidade tenant-scoped/global. | Comportamento real documentado; sem esconder efeitos das constraints ou injetar tenant silenciosamente. |
| SQL-08 | Raw SQL parametrizado e CTE/join pelo tx. | Mesma conexão e policies; `sql.raw` hostil não integra garantia de isolamento. |
| SQL-09 | Relações pai/filho e referências cross-tenant. | RLS em todas as tabelas protegidas; constraints compostas quando necessárias. |
| SQL-10 | Prepared A→B→A na mesma conexão; reconexão. | Resultado respeita GUC atual; handle não declarado transportável entre scopes. |
| TX-01 | Nested nativo com sucesso e rollback para savepoint. | Tenant configurado antes de criar savepoints; escrita nested desfeita sem perder identidade externa. |
| TX-02 | Erro do callback, SQL abortado, begin/commit/rollback falhos e conexão perdida. | Lease externo inclui BEGIN; sucesso libera uma vez, qualquer falha descarta por release(true) uma vez. Preservar primário + falha transacional/cleanup quando distintos; sem sucesso falso ou retry implícito. |
| TX-03 | Pool max1 alternando A/B e max2 com barreira de sobreposição. | Reutilização e paralelismo efetivamente demonstrados, com PIDs registrados na fixture. |
| TX-04 | Root builder criado fora e aguardado dentro; tx/builder/prepared retido. | Escape não é apresentado como protegido; proibição de retenção e resultado observado documentados. |
| TX-05 | Session GUC persistente pré-existente e raw que troca GUC. | Preflight na tx recusa setting não vazio antes do setter/callback; não contar restauração de setting contaminado como proteção. Pool exclusivo e ausência de SET SESSION são pré-condições; mudança pelo raw continua limite. |
| TX-06 | `statement_timeout`, timeout de aquisição e cancelamento HTTP. | Distinguir os mecanismos. Cancelamento HTTP não comprova interrupção SQL nem rollback automático. |
| ROLE-01 | Login direto da aplicação, ownership e atributos. | Sem superuser/BYPASSRLS/ownership; grants mínimos efetivos. |
| ROLE-02 | Membership e possibilidade de recuperar privilégios com SET ROLE. | Role acessível com bypass/ownership torna diagnóstico inseguro, inclusive quando role atual parece restrita. |
| ROLE-03 | FORCE RLS, permissive/restrictive policies, views/definer e TRUNCATE. | Limites comprovados e sem garantias universais; sem grant de TRUNCATE no perfil base. |
| DI-01 | forRoot/forRootAsync, exports reais e dois registros detectáveis. | Um executor compartilhado no boundary suportado, authorizer singleton e configuração não ambígua; exports Nest verificados de módulo consumidor, não só barrel TS. |
| DI-02 | Duas cópias do pacote e dois application contexts. | Sem storage global oculto; instâncias não compartilham contexto por coincidência de Symbol.for. Cópias independentes não têm promessa de coordenação/reentry; apps independentes ficam separados. |
| CACHE-01 | Configuração pública Drizzle e SQL idêntico A/B. | Executor recebe Pool+schema, cria DB no client sem result cache/logger; cache de resultados e opt-in de query cache fora do contrato inicial. Controle incompatível deve expor limite, nunca receber selo RLS. |
| HTTP-01 | HTTP real após AuthGuard com principal confiável. | Authorizer antecede SQL; controller/service usa API explícita. |
| HTTP-02 | Erros, rota pública, response/cancel e paralelismo. | Sem hang, bypass administrativo implícito ou herança indevida. |
| TYPE-01 | Strict, skipLibCheck=false, inferência select/relations/raw/resultado. | Sem `any` na API que apague inferência; rejeições negativas verificadas. |
| PACK-01 | Tarball instalado em projeto consumidor limpo. | Sem import de src/workspace; exports ESM e declarations funcionam no Node26/Nest atual. |
| PACK-02 | Instalação mínima sem peers opcionais de integrações futuras. | Nenhum import transitivo obrigatório de cache/OTel/broker ou driver fora do suporte. |

## 4. Tooling CLI planejado

Tooling não será pré-condição para executar o núcleo em uma aplicação, mas é parte
do planejamento funcional. O plano de implementação separa sua entrega da prova
do executor.

- Inventário explícito e versionado de tabelas físicas, schema, coluna/tipo de tenant
  e classificação scoped/shared; entrada vazia só é válida se declarada intencional.
- `init`: gera plano/artefatos revisáveis, nunca aplica SQL. Testar dry-run sem
  writes, conflito de arquivos, cancelamento e falha parcial sem sucesso falso.
- `check`: valida intenção e contrato do inventário/artefato reconhecido, sem alegar
  compreensão de SQL arbitrário ou segurança de todo arquivo. Não portar regex Prisma.
- `doctor`: inspeção read-only do catálogo e privilégios. Probes de leitura são
  opt-in separado, em sessão dedicada READ ONLY, sem DDL/DML/seed ou funções
  arbitrárias. Testes de escrita pertencem somente ao harness descartável; rollback
  não torna qualquer efeito seguro. Não reaproveitar conexão de runtime em
  diagnóstico privilegiado nem solicitar credenciais admin.
- Argv estrito e saída JSON versionada quando anunciada. Erro de uso antes de
  qualquer efeito; stdout/stderr separados e sanitizados. Códigos de saída precisam
  de contract tests para sucesso, finding, uso, execução, cancelamento e parcial.
- Fixtures precisam detectar inventário incompleto, drift de policies/roles,
  schema/identificadores quoted, memberships e segredos sintéticos em todos os
  ramos de erro. Um catálogo aparentemente saudável não prova auth da aplicação.

## 5. Compatibilidade e distribuição

Cada release candidata deve registrar versões exatas de Node, npm, TS, Nest,
Drizzle, driver, PostgreSQL e, quando testado, pooler. `latest` serve à descoberta,
não à resolução reproduzível de uma execução.

- Executar a lane obrigatória Node26.13.0 + últimas estáveis Nest/Drizzle.
- Usar fixture PostgreSQL18 inicialmente; ampliar versões/pgbouncer somente com
  lanes próprias. Ranges de peers não equivalem a combinações testadas.
- Separar typecheck da biblioteca, typecheck consumidor e build. Falha upstream de
  `.d.ts` continua bloqueante para anunciar suporte estrito, mesmo se runtime passa.
- Empacotar com `npm pack`; inspecionar lista de arquivos, exports, declarations,
  sourcemaps e ausência de `.env`, testes sensíveis e artefatos de pesquisa.
- Instalar o MESMO tarball em consumer ESM limpo e executar DI + HTTP + DB reais.
  Não usar aliases TS que só resolvem dentro do repositório.
- Validar `npm ci --engine-strict`; execução com `--ignore-scripts` em probe
  documental não substitui a instalação normal do produto candidato.
- Auditar dependências diretas/transitivas e licenças antes de release; não usar
  override/downgrade automático para esconder incompatibilidade.

## 6. Gates e critérios de conclusão

| Gate | Condição de saída | Bloqueio |
| --- | --- | --- |
| G2 — planejamento | Arquitetura, decisões/trade-offs, disposição completa das capacidades/melhorias, plano/DAG e revisão independente registrados; links/IDs verificados. | Documento incompleto ou contradição de escopo não resolvida. Não é aprovação do produto. |
| G3 — compatibilidade inicial | Últimas estáveis selecionadas; strict consumer e build básico passam sem contornos proibidos. | Falha `.d.ts`, engines ou exports; não avançar vendendo suporte inexistente. |
| G4 — núcleo SQL | Casos AUTH/CTX/SQL/TX/ROLE críticos passam contra PostgreSQL real com role efetiva. | Qualquer regressão de isolamento, lifecycle ou reaproveitamento de conexão. |
| G5 — integração/artefato | DI/HTTP/TYPE/PACK e exemplo mínimo do tarball passam; docs refletem implementação. | Produto só funciona no monorepo, depende de optional peers ou anuncia superfície não coberta. |
| G6 — tooling/opcionais | Contract tests e integrações reais de cada capacidade adicionada. | Mocks ou inspeção parcial anunciados como suporte real. |

Para cada unidade implementada: `npm run lint`, `npm run typecheck`, `npm test` e
`npm run build`, com scripts reais; checklist e file list da story atualizados.
Hoje não há manifesto raiz: esses comandos não serão apresentados como PASS.
CodeRabbit e QA de implementação não são substituídos pela revisão documental.

Critério de release: zero falhas de segurança, zero skips de casos obrigatórios,
evidência do tarball consumidor e matriz de suporte delimitada. Percentual de
coverage ou benchmark não pode compensar teste obrigatório ausente.

## 7. Método de benchmark futuro

Comparar Drizzle puro + transação/set_config manual equivalente com executor da
biblioteca, mantendo role, policies, pool, dataset e trabalho iguais. Separar custo
de auth/contexto/SQL quando mensurado; aquecer e alternar ordem, repetir execuções,
medir throughput e distribuição de latência sob concorrência e registrar ambiente.
Não transferir percentuais da referência Prisma nem fixar SLA sem requisito.

## 8. Evidência produzida nesta etapa

Resultados efetivamente executados constam em `evidence/stack-*` e
`evidence/postgres-*`, descritos pelos respectivos relatórios de execução. A
conclusão da Etapa 2 deve citar os arquivos concretos e preservar falhas iniciais,
limites, skips e cleanup, sem converter este plano em afirmação de execução.
