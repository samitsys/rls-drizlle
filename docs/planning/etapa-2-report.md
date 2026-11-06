# Etapa 2 — arquitetura Drizzle e planejamento

Data: **04/11/2026**. Status: **Etapa 2 concluída — PASS_DOCUMENTARY_ONLY**.
Escopo: os blocos de arquitetura e planejamento da Etapa 2, não implementação ou
release de toda a biblioteca. Nenhuma etapa futura é considerada executada por
estar descrita neste plano.

## Resultado e documentos

| Entrega | Arquivo |
| --- | --- |
| Regra de acompanhar Nest/Drizzle estáveis atuais e posteriores, sem suporte presumido | [`AGENTS.md`](../../AGENTS.md), Stack e requisitos invariantes |
| Arquitetura, contratos, decisões/trade-offs, componentes e lifecycle | [architecture.md](../architecture.md) |
| Versões-alvo, provas e blocker de suporte | [compatibility.md](../compatibility.md) |
| Disposição de 292 capacidades e 72 melhorias | [capability-disposition.tsv](capability-disposition.tsv), [improvement-disposition.tsv](improvement-disposition.tsv) |
| Famílias, aceites, unidades, DAG e paralelização | [scope-and-sequencing.md](scope-and-sequencing.md) |
| Inventário, CLI mínima/expansão, saída e limites de diagnóstico | [cli-contract.md](cli-contract.md) |
| Casos de verificação, gates e consumidor empacotado | [verification-strategy.md](verification-strategy.md) |
| Revisões independentes e incorporação | [security-review.md](security-review.md), [architecture-review.md](architecture-review.md), [decision-review.md](decision-review.md) |
| Diagnóstico de versões/tipos e metadata canônica | [stack-validation.md](stack-validation.md) |
| PostgreSQL real e lease público do client | [postgres-feasibility.md](postgres-feasibility.md) |

## Decisão técnica consolidada

Direção A: API explícita `transaction(access, callback, options?)`, authorizer
obrigatório antes de adquirir conexão, tenant canônico no callback e frame privado
por unidade. Executor usa **Pool dedicado + schema**, lease exclusivo por
`pool.connect()`, factory pública Drizzle no client **sem cache de resultados**,
preflight de sessão, setter LOCAL e callback com tx nativo. Finally externo inclui
falhas de BEGIN, libera no sucesso e descarta conservadoramente em erro.

Proposta inicial: `pg`, ESM único, NodeNext, tipos preservados, chave default
`app.tenant_id`, configuração única imutável, writes explícitos e roles segregadas.
Sem setter de tenant/bypass público, transação request-wide, facade implícita,
monkey-patching, injeção de campos ou interceptação universal.

O usuário autorizou a direção de maior robustez e continuidade autônoma do
planejamento. Contratos detalhados/recortes permanecem propostas técnicas para
implementação futura, não aceite individual simulado de todos os contratos,
declaração de paridade ou autorização de release.

## Checklist de conclusão da Etapa 2

- [x] Recuperar estado local e conclusões/limites da Etapa 1.
- [x] Comparar alternativas e registrar direção A, trade-offs e não objetivos.
- [x] Especificar identidade/autorização, API, inferência e erros/lifecycle.
- [x] Especificar fronteiras Nest/ALS/SQL, reentrada/savepoints e limitações.
- [x] Definir pool/client/cache, GUC, writes, policies, privilégios e migrations.
- [x] Selecionar direções de driver/formato/organização e versões concretas.
- [x] Investigar strict consumer nas últimas estáveis, sem esconder a falha.
- [x] Mapear todos os 292 IDs de capacidade e 72 melhorias, sem perder IDs.
- [x] Planejar escopo inicial/deferido, dependências/DAG e aceites futuros.
- [x] Definir harness, testes, artefato consumidor e gates de implementação.
- [x] Executar probes upstream PostgreSQL e client lease em alvos descartáveis.
- [x] Incorporar findings independentes de segurança e arquitetura no desenho.
- [x] Concluir re-review final e repetir validação documental dos artefatos finais.

## Evidência executada

### Verificação documental

Comando real:

```bash
/Users/satanare/.nvm/versions/node/v26.13.0/bin/node docs/planning/evidence/validate-planning.mjs
```

Resultado: **PASS_DOCUMENTARY_ONLY, zero falhas**. A execução intermediária teve
119/119 checks; a final inclui este relatório/re-review e os novos links. A
contagem canônica, ambiente e detalhes estão em
[planning-validation.json](evidence/planning-validation.json).

IDs de capacidades: **292/292**, melhorias: **72/72**, sem faltantes/extras/duplicados.
Disposição proposta após reconciliação arquitetural:

| Disposição | Capacidades | Melhorias |
| --- | ---: | ---: |
| Core inicial | 64 | 7 |
| Tooling inicial | 74 | 25 |
| Futura condicionada | 116 | 26 |
| Não portar literalmente | 19 | 0 |
| Spike/evidência bloqueante | 19 | 14 |
| **Total** | **292** | **72** |

“Não portar” não apaga capacidades: alternativa/limite e aceite-fonte permanecem
na linha. P1-25 (decorator de parâmetro) foi adiado porque o contexto canônico
inicial vive no callback, não antes do controller. Gates PO-* da decomposição têm
correspondência explícita com os gates consolidados G2–G6.

### Probes upstream — não produto

- Node **26.13.0**, Nest **12.3.3**, Drizzle **0.45.4**, pg **8.23.1**,
  PostgreSQL **18.6**; manifests, locks, runtime e comandos preservados.
- **22/22** casos Drizzle/PostgreSQL passaram, incluindo três controles que
  confirmam limites, não proteções adicionais. A repetição não dobra a contagem.
- **5/5** probes de client lease passaram: **3 PostgreSQL real + 2 driver fake**;
  não anunciar os dois fake como falha de servidor real reproduzida.
- Compilação Nest isolada/DI/bootstrap delimitados passou; sem HTTP de tenancy.
- Strict Drizzle pg-only reproduziu **70 diagnósticos upstream** em TS7.0.2 e
  TS6.0.3. Metadata canônica: zero diagnóstico local com directives legítimas;
  controle completo remove directives e obtém **9 rejeições locais esperadas**.
  Programa integral continua falhando, não aprovado por esse isolamento.
- Uma tentativa preparatória Docker sem port binding falhou e foi preservada;
  tentativas posteriores usaram recursos novos. Cleanup dos recursos próprios e
  hashes dos arquivos existentes protegidos: **PASS**.

### Quality gates de produto indisponíveis

`npm run lint`, `npm run typecheck`, `npm test` e `npm run build` foram tentados
em Node26, com configs npm vazios separados: todos retornaram **exit 254 / ENOENT**
por ausência de `package.json` raiz. Resultados em
[quality-gates.json](evidence/quality-gates.json). Não são PASS nem falhas de testes
da biblioteca; não existem testes de produto a executar nesse manifesto.
O website não foi usado como substituto.

## Blocker real e fronteira de conclusão

Re-review independente vigente: **PASS_DOCUMENTARY_ONLY**, AR-01–06 resolvidos no
desenho, sem novos blockers de arquitetura. As três observações editoriais foram
incorporadas sem ampliar cobertura. O parecer preserva os findings históricos e
distingue planejamento de QA do produto.

**STACK-B1 / G3 bloqueado:** não há solução strict demonstrada para a última
estável Drizzle. Não se adotou downgrade, RC, skipLibCheck, shims, patches de
node_modules ou dependências de outros bancos para produzir verde artificial.
Implementação/distribuição dependentes desse gate não podem ser anunciadas como
compatíveis antes de compilação integral exit0 e consumidor do tarball real.

O planejamento é concluível com blocker diagnosticado e plano de saída. Não é
correto afirmar “100% da biblioteca pronta”, “isolamento aprovado” ou “todas as
etapas de implementação concluídas”. Nenhuma implementação, publicação npm,
push/PR/tag, credencial administrativa ou alteração em banco existente ocorreu.

Continuam para a etapa de implementação: stories por @sm/@po após aceite do
recorte, resolução do gate G3, código/testes reais dos contratos e consumidor
empacotado. Nome/escopo npm, licença própria e mantenedores precisam de decisão
humana antes de release, não antes de concluir este planejamento.

## File list desta etapa

- `AGENTS.md` — única alteração de regra em arquivo preexistente.
- `docs/architecture.md`, `docs/compatibility.md`.
- `docs/planning/*.md` e os dois TSVs listados acima.
- `docs/planning/evidence/stack-*` — fixtures, fontes, versões, comandos/diagnósticos.
- `docs/planning/evidence/postgres-*`, `client-lease-*`, `run-postgres-feasibility.py`
  — probes, fixture SQL, logs, resultados e preservação.
- `docs/planning/evidence/validate-planning.mjs`, `planning-validation.json`,
  `quality-gates.json` — verificação documental e tentativas de gates.

Nenhuma story de produto foi criada/fechada, nenhum código de tenancy foi
implementado, dependências só foram instaladas em sandboxes externos. Website,
lock raiz e documentos de auditoria da Etapa 1 foram preservados pelos hashes
registrados. Ausência de Git impede diff/histórico integral; os hashes cobrem os
arquivos explicitamente relacionados, não uma prova de todo o filesystem.
