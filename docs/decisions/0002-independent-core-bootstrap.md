# ADR 0002 — Bootstrap e núcleo interno independentes do ORM

Data: **04/11/2026**. Autor do parecer: **@architect**.

**Estado: decisão técnica favorável ao recorte delimitado abaixo, condicionada à
verificação na implementação.** Não é aprovação humana simulada, parecer de QA,
aceite de produto, resolução de G3 ou autorização de publicação. Esta entrega
altera somente este ADR; não implementa código nem modifica o backlog.

## Contexto e evidências

- `AGENTS.md` determina uma biblioteca nova, do zero. `nestjs-tenancy` é referência
  funcional, não código-base, contrato obrigatório ou dependência a herdar.
- [Arquitetura](../architecture.md), §§4–6 e 8: contexto sem imports Nest/Drizzle,
  authorizer obrigatório, metadata canônica, frame privado, ESM único e um pacote
  em `packages/tenancy`. O website é independente.
- [Stack](../planning/stack-validation.md), §§3–4 e 7: Drizzle `0.45.4`/pg
  `8.23.1` produz 70 diagnósticos upstream em TS `7.0.2` e `6.0.3`, inclusive no
  import mínimo público. É problema demonstrado na dependência candidata da nova
  biblioteca, não apenas na referência. **STACK-B1/G3 continua bloqueado.**
- [Sequenciamento](../planning/scope-and-sequencing.md), §4: U03 depende de U00 e
  do conjunto U01; U08 já permite skeleton sem alegação de suporte.
- [Verificação](../planning/verification-strategy.md): AUTH/CTX, qualidade local,
  compatibilidade, SQL real e artefato instalado têm evidências distintas.
- Na inspeção desta revisão não existem `package.json` ou README raiz nem código
  em `packages/tenancy`. Existe `package-lock.json` v3 com `packages: {}`. O
  ambiente informa ausência de repositório Git. Os gates raiz ainda não são
  executáveis; gates do website não os substituem.

Não se atribui ao lock vazio uma instalação conhecida. Este ADR não afirma nova
consulta ao registry nem novas execuções dos probes históricos.

## Decisão 1 — Avançar bootstrap e U03 interno sem importar integrações

**É tecnicamente possível avançar esse recorte com TypeScript `7.0.2` e Node.js
`26.13.0`, sem aguardar a resolução das declarações Drizzle.** A implementação
precisa demonstrar essa possibilidade com seu próprio grafo compilado e testes;
os probes existentes não são um PASS desse núcleo ainda inexistente.

O bootstrap compreende manifestos privados, instalação reproduzível, configuração
ESM/NodeNext e scripts reais de lint/typecheck/test/build. O código compreende
somente contratos próprios de acesso/resolução, validações, erros e `TenantScope`
interno. Pode usar `node:async_hooks`; não importa NestJS, Drizzle, pg ou seus
tipos, nem direta nem transitivamente. Não cria executor, providers Nest, SQL,
drivers falsos, facade ORM ou API pública provisória que pareça proteger dados.

Typecheck e build mantêm `strict: true`, `skipLibCheck: false`, declarations e
imports relativos `.js`, sem alias exclusivo do workspace. O runtime permanece
ESM único. Testes usam `node:test` sobre código compilado e são também checados;
execução por type stripping/transpile-only não substitui typecheck/build.
Ferramenta de lint TypeScript deve ter compatibilidade verificada com TS7; script
vazio ou parser incompatível não satisfaz o bootstrap.

### Contrato interno mínimo de `TenantScope`

1. Cada instância possui seu próprio `AsyncLocalStorage`, privado. Sem singleton
   global, `Symbol.for`, storage recebido do consumidor ou `disable()` por operação.
   Testar instâncias independentes não declara suporte a múltiplos registros Nest,
   multibancos ou coordenação entre cópias físicas do pacote.
2. Authorizer obrigatório na construção/configuração, sem default permissivo.
   Contrato async `authorize(access): Promise<TenantResolution | null>`, aguardado
   uma vez por ingresso válido. A aplicação comprova autenticação/membership; o
   core não autentica `unknown`, JWT ou header por presença.
3. Validar reentrada e input antes de invocar o authorizer. Instalar o frame
   **`authorizing` antes da chamada ao authorizer**, não depois do `await`. Não
   existe identidade autorizada nessa fase. Reentrada na mesma instância durante
   autorização ou trabalho é recusada antes de nova autorização/callback.
4. Capturar e validar o ID canônico retornado: string não vazia, sem NUL ou
   whitespace externo; sem trim/coerção/fallback para o candidato. Copiar para
   objeto próprio `Readonly<{ tenantId: string }>` com freeze runtime. Não congelar
   objetos do consumidor nem reler seu retorno para decidir a identidade usada.
   Regras de domínio/tipo físico seguem o contrato da integração futura.
5. Somente após resolução válida o frame passa a autorizado e o callback interno
   recebe a metadata canônica. Input inválido, negação, retorno inválido,
   sync throw ou async reject impedem esse callback. Principal/tokens não ficam
   armazenados no frame; metadata não contém objeto mutável de resolução externo.
6. Em sucesso ou falha, `finally` marca o frame **`closed`** e o escopo restaura o
   caller. O estado de lifecycle é privado e mutável; a metadata é imutável.
   Descendentes que retêm o frame fechado não podem iniciar nova operação própria:
   falham com `TENANT_SCOPE_CLOSED`, sem apagar o frame para permitir novo ingresso.
   Frame ativo gera `TENANT_TRANSACTION_REENTRY`, conforme os códigos já propostos.
7. Não há getter, setter ou `run` **públicos**, export do storage/frame ou bypass.
   A primitiva de execução necessária aos testes e ao executor futuro é interna,
   acessível apenas a módulos internos, não a entrypoints/exports de consumidor.
   Testes não justificam criar um subpath público de acesso ao contexto.
8. A Promise interna preserva resultado/erro do trabalho e aguarda sua conclusão.
   Erros próprios não incorporam access, tenant privado, tokens ou principal.
   Erros externos não se tornam seguros para serialização por atravessar o core.

Fechar o frame não cancela descendentes nem revoga closures, handles SQL ou tarefas
já iniciadas. O consumidor continua responsável por aguardar trabalho assíncrono.
ALS e metadata comprovam somente controle de contexto, nunca isolamento no banco.

### Ajuste pontual da dependência de U03

A aresta `U00 + U01 -> U03` é excessivamente ampla **para esse código interno sem
integrações**. Refiná-la tecnicamente em duas condições, sem declarar U01 encerrada:

```text
Contrato U00 de auth/lifecycle + bootstrap Node26/TS7 verificado -> U03 interno
U01 compatibilidade integral + U03 interno + demais contratos -> integrações
```

O bootstrap verifica somente ferramentas, tipos Node e núcleo próprio. A parte de
U01 que verifica latest Nest/Drizzle, tipos do adapter e consumidor continua aberta.
U05, o candidato integrado de U08 e os claims G3–G5 não herdam aprovação pelo novo
caminho. Os demais pré-requisitos de U04–U10 não são removidos. A implementação
deve estar associada a story com AC/checklist/file list; este ADR não cria story,
não muda estados de unidades e não aprova toda a matriz de capacidades.

## Decisão 2 — npm workspaces nativo, um pacote e um lock

Usar root **`private: true`**, `workspaces: ["packages/tenancy"]` explícito e
`packages/tenancy/package.json` também **`private: true`** durante o bootstrap.
Um único `package-lock.json` raiz governa essa árvore. `website/` fica fora dos
workspaces e mantém sua instalação independente; isso não exige remover ou
regerar eventual lock do website.

Esta decisão **substitui pontualmente a recomendação de `npm --prefix` da
arquitetura §8**, não ESM, driver ou limites lógicos. A necessidade concreta é
tornar os gates raiz reais e instalar/testar o único pacote de forma uniforme.
Workspace nativo do npm não exige Nx/Turbo/Lerna, novos pacotes por componente ou
framework de monorepo. Não há benefício de performance alegado.

| Alternativa | Benefício | Custo/risco e disposição |
| --- | --- | --- |
| Dois prefixes/duas instalações e locks, root + pacote | Isolamento físico mais explícito; alinhada à proposta anterior. | Duas árvores e comandos de instalação; coordenação duplicada de ferramentas/gates. Não escolhida para este bootstrap. |
| Um workspace nativo/um lock raiz | Um `npm ci` instala ferramentas/pacote; scripts raiz encaminham gates uniformemente. | Hoisting e symlink podem esconder dependências ausentes e problemas de distribuição; escolhida com verificação externa posterior obrigatória. |

Gates raiz `lint`, `typecheck`, `test` e `build` devem encaminhar ao workspace
**nomeado explicitamente**, por exemplo `npm run typecheck --workspace=packages/tenancy`.
Sem `--if-present`, sucesso para zero testes ou wildcard que capture o website.
Ferramentas podem residir na raiz, mas os manifests devem declarar dependências
no owner correto; hoisting não autoriza imports de dependências não declaradas.

Registrar versões exatas das ferramentas e npm observado, executar instalação
limpa com `npm ci --engine-strict` e preservar integridades no lock. A atualização
do lock vazio existente deve ser gerada pelo npm a partir dos manifestos, com
mudança inspecionada, não apagada para ocultar histórico. Não criar lock adicional
em `packages/tenancy`. Não instalar integrações só para simular completude do core;
reconferir últimas estáveis quando essas integrações entrarem. Nomes locais privados
não decidem nome/escopo npm, licença ou mantenedores de release.

## Fronteiras de claims e critérios de verificação

Antes de concluir a implementação delimitada, registrar comandos, exits, versões
e resultados reais para:

- [ ] Node **`26.13.0`**, npm concreto e TS **`7.0.2`** efetivamente executados;
  instalação limpa por lock sem ler `.env` ou reutilizar credenciais/banco.
- [ ] `npm run lint`, `npm run typecheck`, `npm test` e `npm run build` raiz
  executam verificações reais do pacote e propagam qualquer falha.
- [ ] Grafo de código, testes e declarations do core não alcança Nest/Drizzle/pg;
  compilação estrita integral **desse recorte** passa. Não excluir código integrado
  futuramente existente para manter um falso typecheck global verde.
- [ ] AUTH-01/02/03 no limite interno: configuração/input inválidos, negação,
  throw/reject, retorno inválido e tenant canônico diferente do candidato; nenhum
  callback indevido. Mutação posterior de input/resolução não altera a metadata;
  mutation da metadata é recusada estaticamente e bloqueada em runtime.
- [ ] CTX-01/02/03 no limite interno: A/B concorrentes com sobreposição controlada,
  A→B→A sucessivos, instâncias separadas, restauração em sucesso/erro, reentrada
  inclusive no authorizer e descendentes após fechamento em sucesso/falha. Contar
  chamadas do authorizer/callback para provar a ordem, sem sleeps como oracle.
- [ ] Erros próprios com canários não vazam dados sensíveis; retorno e rejeição do
  trabalho são preservados. Nenhum teste recebe acesso público privilegiado ao ALS.
- [ ] Instalação reproduzível não depende de artefato stale ou compilador global;
  website e sua árvore não participam dos gates do pacote.

Esses resultados autorizam somente afirmar **bootstrap e controle interno
verificados**, se realmente executados. Não concluem AUTH HTTP, DI, SQL, roles,
pool reuse, cancelamento, exports públicos finais ou pacote consumidor instalado.
Workspace symlink não substitui tarball instalado fora da árvore.

**G3 permanece bloqueado** até compilação estrita integral e demais critérios do
gate, com latest estáveis reconferidas, incluindo o grafo ORM real e consumidor.
G4/G5 exigem PostgreSQL real e artefato integrado conforme o plano. Não alterar
`.d.ts` de terceiros, autorizar patch-dependency, adotar RC/downgrade,
`skipLibCheck`, shim ou mascaramento de diagnósticos por este ADR.

Se o recorte exigir imports transitivos Drizzle, API pública de manipulação do
contexto, callback antes da autorização ou contorno de tipos, o parecer favorável
**não se aplica**: reportar blocker e revisar a fronteira antes de implementar.

## Verificação desta revisão

Leitura documental e inspeção de estrutura/lock, sem instalação, código, banco ou
quality gates executados. README e manifesto raiz ausentes; `RTK.md` herdado não
encontrado. Nenhum PASS de implementação, QA ou compatibilidade é concedido aqui.
