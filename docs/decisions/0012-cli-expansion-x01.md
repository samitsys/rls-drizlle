# ADR 0012 — Expansão X01 na CLI existente

Data: **06/11/2026**. Estado: **DESIGN_FROZEN_FOR_PO_AND_IMPLEMENTATION**.
Autor: Architect. Story019/X01; não é implementação, aceite de AC ou QA.

## Entendimento confirmado

O coordenador transmitiu a autorização humana para implementar X01 e a escolha
da abordagem1: expandir a CLI no mesmo pacote/bin. `init`/`check` são offline;
SQL é revisável e nunca aplicado. Probes A/B são opt-in, somente leitura, com
oráculo explícito; batch tem limites e resultados individuais. Índices são
observação/recomendação, sem criação automática. Inventários/doctor V1/V2 ficam
preservados. JSON não executa SQL, callbacks, imports TS ou configuração da app.

Fontes: `docs/planning/cli-contract.md`, `scope-and-sequencing.md` (X01), fontes
atuais em `packages/tenancy/src/cli/` e escopo confirmado na delegação019.
Não se presume paridade integral com Nestarc, nem se importa sua implementação.

## Alternativas e Decision Log

| Opção | Trade-off | Disposição |
| --- | --- | --- |
| **1. Expandir a CLI existente** | Reutiliza parser, perfis, catálogo, lifecycle e bin; exige regressão estrita dos formatos antigos. Sem novo bootstrap/dependência runtime. | **Escolhida pelo usuário**. |
| 2. Outro pacote/bin | Separa distribuição, mas duplica empacotamento, testes instalados e fronteiras de versões sem necessidade demonstrada. | Não escolhida. |
| 3. Plugins/SQL livre/parser universal | Mais extensível, porém abre execução arbitrária e equivalência SQL impossível de atestar com evidência atual. | Fora do escopo seguro. |

| Decisão | Justificativa e consequência |
| --- | --- |
| D1 — um pacote, um bin, núcleo independente | `tenancy-internal` mantém caminho/exports atuais; somente CLI e testes evoluem. Não importar Drizzle/Nest/core runtime na CLI. |
| D2 — geração fechada + comparação canônica | Inventário já declara intenção. `init` produz SQL+manifesto determinísticos; `check` regenera ambos a partir da intenção externa e compara bytes, não confia só no hash declarado. Sem parser/normalizer SQL genérico. |
| D3 — publicação local não transacional | Recusar destino existente por padrão; `--overwrite` é consentimento explícito. Staging privado e publicação por arquivo, com partial6 após mutação visível incompleta. Não prometer atomicidade do par. |
| D4 — probe separado do doctor | Reutilizar guards antes de leituras protegidas; cliente runtime novo, mesma transação READ ONLY, GUCs LOCAL e oráculo de conteúdo A/B distinto. Nenhuma seed ou elevação de role. |
| D5 — batch limitado, isolamento por alvo | Cada target recebe cliente/resultado próprio; deadline interrompe e aguarda cleanup. Resultados mistos completos não são confundidos com execução parcial. |
| D6 — catálogo de índices advisory | Identidade física/attnum, leading key, validade, método e flags; nenhuma inferência de performance, EXPLAIN ANALYZE ou CREATE INDEX. |

## Preservação e limites

- Contratos implementáveis, schemas, flags, precedências, budgets e testes estão
  no [desenho019](../implementation/019-cli-expansion-design.md). SchemaVersion3
  vale somente para novos comandos; `inventory`/`doctor` mantêm1/2 e exits0–5.
- Preservar ADR0008 (pg-owned/app Pool-owned), ADR0009 contextual e ADR0010:
  DrizzleRC.5 exata, mysql2 dev3.24.6, strict/EOPT/skipLibCheck:false,
  native1/exatos quatro TS2420 e emissor condicionado/native2. CLI pg-only pode
  ter compilação isolada native0; isso não transforma o pacote inteiro em PASS.
- Nenhuma mudança de API de negócio, auth, runtime/Nest, config base, dependência,
  pin, manifesto de pacote ou grafo escondido é necessária por esta decisão.
- READ ONLY não é sandbox: funções em policies podem executar em SELECT.
  Catálogo desconhecido, dependência custom ou policy extra bloqueiam probes.
  Operador fornece contextos confiáveis; a CLI não autentica usuários da aplicação.
- Oráculos podem ficar obsoletos: divergência com conteúdo esperado sem violação
  inequívoca é inconclusive. Não certificar isolamento universal, escritas, RLS
  perante administrador hostil ou alterações concorrentes de DDL/roles/builtins.
- Filesystem pressupõe diretório local confiável e sem escritores concorrentes;
  APIs Node não oferecem transação multi-arquivo nem openat/CAS portável.
  Symlinks são recusados; não alegar resistência a troca hostil de ancestrais.

## Documentação e compatibilidade

Grounded-docs consultado em06/11/2026: Node26.13.0 (`fs`, AbortSignal, `node:test`),
PostgreSQL18 (RLS, READ ONLY, GUC, catálogos, policies, grants e savepoints) e
node-postgres Client; source da tag **pg@8.23.1** conferido para lifecycle.
URLs e limites de versão estão no desenho. Busca Node retornou páginas antigas;
foram substituídas por leitura das URLs exatas26.13.0. Consulta não é teste.
Sem novos contratos Drizzle/Nest nesta frente; pins existentes apenas preservados.

## Registro e encaminhamento

Uma execução de desenho estrutural autorizada; sem subagentes adicionais, código,
instalação, gates, DB ou recursos de teste. Apenas este ADR e desenho019 escritos
na worktree `x01-cli`. Story/ledger pertencem ao coordenador/SM/PO. PO reconcilia
os ACs antes de implementação; QA independente avalia a entrega futura.
Checklist Architect-First aplicado proporcionalmente: JSON preservado em vez de
YAML, sem scripts/artefatos de metaprocesso. Sem publicação, commit, push ou PR.

Memória consultada: **sim** — briefing/listagem read-only, busca CLI013/014;
reutilizados guard pré-deparse e contexto experimental recebido do coordenador.
Handoff antigo de outra frente não consumido. Falhas próprias de navegação:
`RTK.md` ausente e busca inicial em `packages/cli` inexistente; corrigida pela
estrutura real, sem replay de testes. Nenhum finding de produto nesta autoria.
