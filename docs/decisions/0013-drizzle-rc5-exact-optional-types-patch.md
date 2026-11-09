# ADR 0013 — patch explícito dos typings RC.5 sob exactOptionalPropertyTypes

Data: 06/11/2026. **Decisão humana autorizada; desenho pronto para implementação.
Patch não implementado nem aplicado por este ADR. Não é aprovação de QA.**

## Autorização e precedência

O usuário pediu “resolva e termine”, escolheu “Resolver os quatro TS2420” e
autorizou explicitamente **patch versionado e reproduzível dos typings do
`drizzle-orm@1.0.0-rc.5` no desenvolvimento e consumidores de teste, sem alterar
JS/runtime nem relaxar TypeScript**. Não autorizou commit/merge, push, PR,
publicação, novos recursos externos, dependências ou outro pin.

Esta decisão substitui **somente a proibição desse patch** nos ADRs0005–0010 e
nas orientações anteriores. Mantém Node26.13.0, npm11.20.0, TypeScript7.0.2,
Nest12.3.3, DrizzleRC.5 exato e mysql2dev3.24.6; `strict:true`,
`exactOptionalPropertyTypes:true`, `skipLibCheck:false` e demais verificações
existentes. Não revoga a evidência histórica de native1/native2 ou transforma
waiver em PASS. O caminho corrigido precisa demonstrar **CLEAN/native0 real**;
não pode cair silenciosamente no waiver se a aplicação do patch falhar.

## Problema observado e correção escolhida

As classes PgPolicy/PgRole e CockroachPolicy/CockroachRole possuem propriedades
obrigatórias cujo tipo indexado inclui `undefined`. Implementam interfaces cujas
propriedades opcionais não o admitem explicitamente quando EOPT está ativo.
O primeiro campo incompatível de cada classe produz um dos quatro TS2420
conhecidos. Corrigir só esses quatro primeiros campos deixaria os seguintes
incompatíveis; não remover `implements` nem tornar os campos das classes opcionais.

Alterar **somente** as propriedades das quatro interfaces `*Config`, nos dois
formatos de declarações, de `campo?: T;` para `campo?: T | undefined;`:

| Interface | Campos por arquivo | Formatos | Alterações |
| --- | --- | --- | --- |
| PgPolicyConfig | `as`, `for`, `to`, `using`, `withCheck` | `.d.ts`, `.d.cts` | 10 |
| CockroachPolicyConfig | mesmos cinco campos | `.d.ts`, `.d.cts` | 10 |
| PgRoleConfig | `createDb`, `createRole`, `inherit` | `.d.ts`, `.d.cts` | 6 |
| CockroachRoleConfig | `createDb`, `createRole` | `.d.ts`, `.d.cts` | 4 |

**30 alterações, oito arquivos, 360 bytes adicionais**, calculados em memória
sobre os bytes instalados, sem escrita em dependências. Não há alteração de
imports, exports, assinaturas, classes, posições de linhas ou comentários.
Os arquivos JS/CJS já declaram os campos e atribuem os valores de `config`, que
podem ser `undefined`; isso sustenta a coerência da declaração, não uma nova
garantia de execução SQL ou de suporte Cockroach/CJS da biblioteca.

É um alargamento deliberado e local dos tipos de configuração upstream: permite
`{ campo: undefined }` nesses 15 campos lógicos. Não permite strings/valores
inválidos nem relaxa a distinção ausência/undefined em outros contratos.
Testes positivos e negativos devem demonstrar ambos os limites.

## Receita, distribuição e aplicação explícita

Escolha mínima: **um helper standalone versionado**,
`packages/tenancy/compat/drizzle-rc5-exact-optional-types.mjs`, contendo a receita
fechada, os oito preimages/postimages, campos e identidade exata do pacote.
Sem dependência adicional, framework de patches, arquivo de configuração aberto
ou mecanismo de aprendizado de hashes do checkout.

O manifest do pacote passará a incluir explicitamente esse arquivo em `files`,
além de `dist`. Esse é tooling distribuído, **não export de runtime**, novo bin
ou import de root/Drizzle/Nest/CLI. Nenhum `postinstall`, `prepare` ou hook de
instalação que modifique peer dependencies. Não usar `patch-package` nem exigir
que o consumidor copie fontes/scripts do monorepo.

Invocações planejadas, não executadas nesta decisão:

```sh
# Desenvolvimento, depois da instalação normal, a partir do root do workspace:
node packages/tenancy/compat/drizzle-rc5-exact-optional-types.mjs --apply --project-root "$PWD"

# Consumidor externo, depois de install/ci, a partir do root do consumidor:
node node_modules/@rls-drizzle/tenancy-internal/compat/drizzle-rc5-exact-optional-types.mjs --apply --project-root "$PWD"
```

O diretório passado identifica **uma instalação local** com `package-lock.json`
e `node_modules/drizzle-orm` regulares. Não descobrir nem alterar dependências
globais, outras worktrees, stores compartilhados, symlinks ou cópias alternativas.
`--check --project-root ...` será inspeção read-only, não aplicação implícita.
Após `npm ci` é necessária nova aplicação explícita. A instalação por si só não
passa a entregar um Drizzle upstream corrigido.

O helper reconhecerá somente o pacote/URL/SRI exatos e os estados completos
**PRISTINE** ou **PATCHED** da tabela do desenho020. `--apply` transforma todos
os oito preimages em postimages ou verifica o estado PATCHED idempotente.
`--check` informa o estado, sem autorizar compilação por conta própria.
Estado parcial, arquivo/chave de receita desconhecido, bytes inesperados,
resolução ambígua ou identidade divergente falham sem tentativa de “consertar”.
Receita embutida não aceita overrides de versão, hashes, paths ou transformações.

## Integridade e proveniência

Identidade upstream observada no lock e manifest instalado:

- versão: `1.0.0-rc.5`;
- resolved: `https://registry.npmjs.org/drizzle-orm/-/drizzle-orm-1.0.0-rc.5.tgz`;
- SRI: `sha512-7BMYTsAZbQ9DcQCtLG4G202Hq6nc/e8o1EBKN6nBweRI8EGPFe/VdyvWQCsU9fuZSiRjNpELolUSi//JFBq+lw==`.

O SRI continua identificando o **tarball original**, não os bytes pós-patch.
Não reescrever lock/integrity, package.json upstream ou versão instalada para
fingir que os postimages vieram do registry. A identidade corrigida é a tupla
upstream + receita/helper SHA256 + oito postimages. O recibo é evidência vinculada
a essa tupla; nunca substitui a releitura física ou o compiler real.

Somente as oito declarações podem mudar no Drizzle. JS, CJS, maps e demais
arquivos devem permanecer idênticos; comentários `sourceMappingURL` permanecem,
com a ressalva de que mapas de declaração upstream não foram regenerados.
Operação limitada a arquivos regulares, leituras bounded, `O_NOFOLLOW`, identidade
de pais/FDs, ownership, staging/lease próprios e rollback verificável. Não prometer
atomicidade do conjunto de oito renames ou segurança contra processo hostil que
controle os diretórios. Interrupção sem recuperação comprovada bloqueia o uso da
instalação; não apagar resíduos de ownership incerto nem aceitar estado misto.

## Integração com G3/G5

O tooling atual contém hashes upstream rígidos em `installation`,
`verifyInstalledCompilerPins` e na validação de emissões retidas. Eles precisam
reconhecer a identidade corrigida sem aceitar qualquer modificação arbitrária.
No caminho atual patch-required, full checker, target checker e emitter devem
terminar0, sem diagnósticos, com grafo/inputs/outputs/configs íntegros.
Emissão CLEAN usa `noEmitOnError:true`; native exits nunca são reescritos.

Manter oracles/fixtures/snapshots históricos dos waivers e sua validação
independente. Testes históricos podem continuar caracterizando PRISTINE + quatro
erros, sem transformar essa alternativa em fallback da entrega corrigida.
Negativos existentes permanecem integrais: baseline upstream4→0; cada execução
removed/repaired conserva seus erros locais e native1, inclusive16 locais e
23+11 instalados. O core-only não aplica patch nem passa a depender de Drizzle
para importar/executar o root.

Consumidores Nest e exemplo devem instalar o **mesmo novo tgz** fora do checkout,
aplicar o helper **da instalação**, e obter CLEAN/native0 em compilação/emissão
próprias, seguidas dos casos instalados e finalização independente normais.
R8 permanece prova histórica de X01, não prova do novo artefato. Os oito `.d.cts`
e `.d.ts` corrigidos não autorizam anunciar suporte geral CJS: verificar o grafo
`.d.cts` em fixture type-only separada; o pacote continua com exports `import`.

## Alternativas rejeitadas

- **Manter só waiver:** não resolve o objetivo humano de eliminar os quatro erros.
- **Remover implements/usar shim/suppressions/EOPTfalse/skipLibCheck/noCheck:**
  esconde a incompatibilidade ou reduz verificações; fora da autorização.
- **Editar runtime/classes ou mudar versão/compiler/driver:** desnecessário e não
  autorizado; a divergência demonstrada está nas interfaces de declaração.
- **Postinstall sobre o peer ou hook global:** mutação invisível em instalações
  alheias e sem opt-in; o consumidor deve saber por que seus bytes mudam.
- **Helper emitido em dist:** possível, mas exigiria primeiro emitir com waiver
  para obter a ferramenta que corrige o próprio build. O `.mjs` standalone evita
  esse bootstrap e mantém o inventário de outputs TypeScript sem exceções novas.

## Condição de conclusão e fontes

Detalhamento executável por SM/PO/Dev: [desenho020](../implementation/020-types-patch-design.md).
Este ADR não implementa, testa nem aprova a correção. QA independente fará uma
rodada após integração, sem reruns preventivos do autor. Só evidência nova poderá
atualizar o status corrente para CLEAN; sem suporte global, release ou publicação.

Inspeção read-only: declarações/JS instalados, manifest/lock, pipeline de emissão,
pack authority e validações instaladas. Base histórica: [ADR0010](0010-mysql2-and-undefined-type-admission.md),
[QA R8](../qa/019-cli-expansion-x01-review-r8.md), freeze R8
`e5877ae48af4565060771f9dc929d77b98e33c89a06c474a2d699c192a5bae01` e tgz
`9bb79db53155b8befdde6af56760fd05e4a8ec7977848ac7a327c37b11379291`.

Documentação grounded-docs reutilizada do coordenador: Drizzle RLS e TypeScript
EOPT (RC.5 não indexado; documentação genérica não prova os bytes do RC.5).
Consultas adicionais desta decisão: Node.js26 `fs` e npm11 `package.json#files`.
APIs utilizadas existem na linha26; funcionamento concreto em26.13.0 continua
por testar. Não houve instalação, compiler, teste, runtime, banco ou benchmark.
