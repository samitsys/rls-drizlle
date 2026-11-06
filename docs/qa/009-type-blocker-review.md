# QA parcial por finding real — 009B / TS2420

**Resultado: BLOCKED para admissão/emissão integrada.** A rodada nova confirmou
quatro TS2420 upstream fora do waiver e encontrou nove warnings locais bloqueadores
de lint. **Não é verdict de story, QA PASS/Done ou aprovação de ACs pendentes.**

Revisor: **Quinn (@qa), execução independente dos autores009/010/013**.
Data: **04/11/2026 UTC**. Nenhum agente adicional. Escrita restrita a este relatório,
`docs/qa/evidence/009-type-blocker.json` e instrumento próprio
`docs/qa/evidence/009-type-blocker-audit.mjs`.

## Rodada integrada nova, uma vez por comando

Árvore congelada: contrato009B + harness010 offline + CLI013 offline, incluindo
todos os `src/**/*.ts` e `tests/**/*.ts` do checker raiz. Não foi repetido mínimo006.
Architect pode escrever docs em paralelo; esses documentos não são inputs desta
rodada. Foram conferidos **52 hashes de inputs antes/depois** e **27 arquivos de
outputs preexistentes**, sem alterações. Não se usaram outputs antigos como sucesso.

Runtime observado e fornecido: binário absoluto
`/Users/satanare/.nvm/versions/node/v26.13.0/bin/node`, **v26.13.0, darwin/arm64**.
PATH começa em `/Users/satanare/.nvm/versions/node/v26.13.0/bin`; npm CLI absoluto
da mesma instalação. Scripts reais raiz encaminham ao workspace. Env allowlist,
HOME/TMP/cache/configs npm vazios próprios; sem `.env`, tokens ou ambiente de DB.
O observado tem o extra `__CF_USER_TEXT_ENCODING`, sem atribuir origem/impacto.

| Comando efetivo via Node/npm absolutos | UTC | Exit nativo do comando |
| --- | --- | ---: |
| `npm run lint` | 20:22:38.197Z–20:22:38.718Z | **1** |
| `npm run typecheck` | 20:22:38.718Z–20:22:40.177Z | **1** |
| `node node_modules/typescript/bin/tsc -p packages/tenancy/tsconfig.json --showConfig` | Na mesma execução | **0**, somente config efetiva |

Tooling instalado: **TypeScript7.0.2**, Drizzle **1.0.0-rc.5**, pg e @types/pg
**8.23.1**. Lock:
`09e874d8ef0f6f618f78dac8ed7c49d66a626ca5590f60076dc466d11502b68a`.
Não houve install/ci/test/build/clean, DB, emissor, pack ou execução de artefato.

Config efetiva: `strict:true`, `skipLibCheck:false`,
**`exactOptionalPropertyTypes:true`**, `noEmit:true`, `noEmitOnError:true`, NodeNext.
Base intacta, SHA256
`70f2711d19eac74e66b12a57db7d9786651e8e1043ce3b4329bbca7a30f1e036`.
`showConfig.files` inclui 22 fontes/testes, inclusive `executor-contract.types.ts`,
harness/fixtures010 e CLI/testes013; não é o projeto focal reduzido da faseB.

## Diagnósticos TypeScript — sete upstream / zero locais

**TYPE-009B-01 — high, bloqueante.** Owner da declaração: **Drizzle upstream**;
encaminhamento: **coordenador/Architect**, com decisão humana se mudar autorização.
Os quatro novos abaixo **não** são aceitos pelo ADR0005. Saída literal, paths
relativos à raiz (o stdout bruto usa `../../node_modules/` a partir do workspace):

```text
node_modules/drizzle-orm/cockroach-core/policies.d.ts(14,15): error TS2420: Class 'CockroachPolicy' incorrectly implements interface 'CockroachPolicyConfig'.
  Types of property 'as' are incompatible.
    Type '"permissive" | "restrictive" | undefined' is not assignable to type '"permissive" | "restrictive"'.
      Type 'undefined' is not assignable to type '"permissive" | "restrictive"'.
node_modules/drizzle-orm/cockroach-core/roles.d.ts(7,15): error TS2420: Class 'CockroachRole' incorrectly implements interface 'CockroachRoleConfig'.
  Types of property 'createDb' are incompatible.
    Type 'boolean | undefined' is not assignable to type 'boolean'.
      Type 'undefined' is not assignable to type 'boolean'.
node_modules/drizzle-orm/pg-core/policies.d.ts(14,15): error TS2420: Class 'PgPolicy' incorrectly implements interface 'PgPolicyConfig'.
  Types of property 'as' are incompatible.
    Type '"permissive" | "restrictive" | undefined' is not assignable to type '"permissive" | "restrictive"'.
      Type 'undefined' is not assignable to type '"permissive" | "restrictive"'.
node_modules/drizzle-orm/pg-core/roles.d.ts(8,15): error TS2420: Class 'PgRole' incorrectly implements interface 'PgRoleConfig'.
  Types of property 'createDb' are incompatible.
    Type 'boolean | undefined' is not assignable to type 'boolean'.
      Type 'undefined' is not assignable to type 'boolean'.
```

Somente estas três tuplas continuam aceitas, sem transformar o exit1 em PASS:

| Path relativo a `node_modules/drizzle-orm/` | Código | Mensagem literal |
| --- | --- | --- |
| `singlestore/driver.d.ts:8:47` | TS2307 | Cannot find module 'mysql2' or its corresponding type declarations. |
| `singlestore/driver.d.ts:9:60` | TS2307 | Cannot find module 'mysql2/promise' or its corresponding type declarations. |
| `singlestore/session.d.ts:9:79` | TS2307 | Cannot find module 'mysql2/promise' or its corresponding type declarations. |

O multiconjunto integrado contém **3 aceitos + 4 não aceitos**; portanto não atende
à admissão exata do ADR0006. Nenhum erro local TS/TS2578 foi observado nesta rodada.
Isso **não** aprova inferência/negativos: remoção de directives e mutações com
contraprovas da009 continuam pendentes, assim como ACs não implementados.

### Causa estática e alcance por imports públicos reais

Não é erro de configuração local nem import direto indevido de Cockroach pelo
produto. O flag é preexistente e intencional em `tsconfig.base.json:9`; o arquivo
tem o mesmo hash registrado antes da integração no ADR0006. Não foi criado para
este experimento. O mínimo anterior não herdava esse conjunto de flags.

Nas duas policies: `Config.as?: 'permissive' | 'restrictive'` (linha8), mas a classe
que declara `implements Config` (linha14) possui campo **obrigatório**
`readonly as: Config['as']` (linha18). O indexed access inclui `undefined`; com
exact optional, a interface não aceita esse valor quando a propriedade existe.
Nas roles ocorre a mesma inconsistência: `createDb?: boolean` (linha4) versus
`readonly createDb: RoleConfig['createDb']` (Cockroach linha11, Pg linha12).
Não se atribuiu a causa à implementação do executor, inexistente neste recorte.

Nove arestas literais dos arquivos instalados foram conferidas, sem outro compile:

```text
src/drizzle/contracts.ts:1 -- drizzle-orm (exports '.'.import.types) --> index.d.ts
  index.d.ts:12 --> column-builder.d.ts:2 --> cockroach-core/index.d.ts
    :37 --> cockroach-core/roles.d.ts
    :38 --> cockroach-core/policies.d.ts
src/drizzle/contracts.ts:3 -- drizzle-orm/pg-core (exports './*'.import.types)
  --> pg-core.d.ts:1 --> pg-core/index.d.ts
    :44 --> pg-core/roles.d.ts
    :45 --> pg-core/policies.d.ts
```

`src/drizzle/index.ts` exporta o contrato; a fixture importa esse subpath público
pelo mapping source da config. A fixture também usa root/pg-core públicos. O
diagnóstico do checker integrado confirma que as quatro declarations participaram
da checagem. Wildcard público e wrappers `pg-core.d.ts`/`node-postgres.d.ts` foram
lidos; não se presumiu inexistente export explícito por driver. Isso não prova
pacote empacotado/consumer instalado ou carregamento dessas classes em runtime.

## Findings locais de lint, separados do problema upstream

**Exit1: 9 warnings, 0 errors do oxlint**, por `--deny-warnings`. Nenhum warning
foi ignorado ou convertido em sucesso. As localizações são da fonte congelada:

| ID / owner | Regra | Path:linha:coluna | Ocorrência |
| --- | --- | --- | --- |
| LINT-009B-01 / Dev009 | `eslint(no-unused-vars)` | `packages/tenancy/tests/executor-contract.types.ts:58:9` | `wrong` |
| mesmo | `eslint(no-unused-vars)` | `packages/tenancy/tests/executor-contract.types.ts:83:7` | `arbitrary` |
| mesmo | `eslint(no-unused-vars)` | `packages/tenancy/tests/executor-contract.types.ts:85:7` | `cached` |
| mesmo | `eslint(no-unused-expressions)` | `packages/tenancy/tests/executor-contract.types.ts:77:1` | `db.pool` |
| mesmo | `eslint(no-unused-expressions)` | `packages/tenancy/tests/executor-contract.types.ts:79:1` | `db.withoutTenant` |
| mesmo | `eslint(no-unused-expressions)` | `packages/tenancy/tests/executor-contract.types.ts:81:1` | `db.run` |
| LINT-013-01 / Dev013 | `eslint(no-useless-escape)` | `packages/tenancy/src/cli/inventory.ts:91:40` | Escape redundante de `[` |
| mesmo | `eslint(no-control-regex)` | `packages/tenancy/src/cli/inventory.ts:178:68` | Regex de controles na justificativa |
| mesmo | `eslint(no-control-regex)` | `packages/tenancy/src/cli/argv.ts:53:42` | Regex de controles no argumento |

Severidade **medium**, mas bloqueiam o gate vigente. Ação permitida, após liberação
de edição pelo coordenador: owners corrigirem uso/nomes/expressões e representação
da validação, sem remover assertions/directives, reduzir negativos, desligar regras
ou deixar de rejeitar C0/DEL. Exemplos de direção: consumir explicitamente uma
expressão proibida com `void`, ou nomear variável intencionalmente não usada conforme
convenção existente; preservar a contraprova correspondente. Não executei essas
correções. Não é necessária nova autorização de waiver para correções locais de lint.

## Decisão necessária e trabalho que pode continuar

- **Sem decisão nova:** manter admissão bloqueada; encaminhar os findings de lint;
  completar/revisar documentação, contratos e tooling offline dentro de ownership
  já autorizado, sem declarar conclusão integrada ou executar artefatos não admitidos.
- **Não existe correção local permitida identificada para os quatro TS2420** no
  pacote/flags atuais. A falha é estrutural das declarations instaladas. Corrigir
  source da biblioteca não torna esses `implements` upstream compatíveis.
- O usuário pode decidir aguardar solução upstream. Para mudar versão, política
  de tipagem ou aceitar os quatro diagnósticos adicionais, é necessária **decisão
  humana explícita e delimitada**, seguida de desenho/revalidação próprios. Esta
  revisão **não recomenda nem concede** ampliação automática do waiver.
- Não instalar mysql2, patch/shim, relaxar exact optional/skipLibCheck, usar noCheck
  ou excluir o grafo. Não emitir o produto com sete diagnósticos. ADR0006 autoriza
  somente a admissão condicionada ao multiconjunto exato já aceito, não esta saída.

Focos010/013 e zero erros TS locais não aprovam G3 integral. Test/build, distribuição,
PostgreSQL real/roles/RLS, Nest/HTTP e consumer permanecem não verificados aqui.
Nenhuma alteração de story, lifecycle, gate final, ADR, source, manifest ou lock.

## Evidência e controle de execução

Lidos faseB/publicContract, ADRs0005/0006, configs e as quatro declarations.
Archive histórico foi **integralmente decodificado Brotli/base64**, parseado e
conferido: **111267 bytes**, SHA256
`1e430dd8209c00d29b6beb17b45ad8a46dacae9af51708f581ae16623bb7a360`.
Conteúdo completo está também em `historical.completeDecodedArchive` da evidência QA.
Exits históricos **checker mínimo1 / emissor mínimo2 / contrato focal1** preservados;
não se reexecutou nenhum deles. Os quatro TS2420 atuais coincidem exatamente com
path/posição/código/mensagem focal histórica, não só contagem. Não houve emissor
do produto com sete erros nesta revisão nem no relatoB auditado.

Arquivo com stdout/stderr integrais novos, argv/cwd/UTC/exits, hashes, config
efetiva, declarations, findings e hashes before/after:
**`docs/qa/evidence/009-type-blocker.json`**.

SHA256: **`11a726defe2836cd3f314adcd75ea54d6fac5d5d08288d637fe613b4e9424934`**.
Instrumento executado: `docs/qa/evidence/009-type-blocker-audit.mjs`, SHA256
`476591a68ac23b5239c2a15b47ab4d02cedad638137b3e9d2994b5a6be689463`.

| Execução própria | Motivo | Exit / resultado |
| --- | --- | --- |
| Node inline: metadata009 | Localizar publicContract/archive sem executar probes | 0 |
| Node inline: Brotli/bytes/hash/JSON | Conferir integridade do archive completo | 0 |
| Primeiro instrumento QA | **falha própria**: faltou chave de fechamento em função, erro de sintaxe antes de qualquer código/gate/TMP | 1; corrigido só instrumento próprio |
| Instrumento QA corrigido | Rodada integrada única por finding real | Wrapper0 de coleta; runtime0, **lint1/typecheck1**, showConfig0 |
| Node inline: logs/focal/config | Leitura integral dos novos logs e diagnóstico histórico pertinente | 0 |
| Node inline: arestas/imports/hashes | Prova estática por finalidade específica, sem checker extra | 0 |
| Node inline: JSON/tuplas/digests/TMP | Conferência final da evidência e igualdade das quatro tuplas novas | 0 |
| Node inline: relatório/hash/freeze/TMP | Pós-escrita: digests no relatório, 52 inputs atuais, fences e ausência do TMP | 0; sem gates adicionais |

Wrapper0 significa coleta e verificações de preservação concluídas, **não gates
passando**. Uma falha própria preparatória não causou rerun: lint e typecheck foram
executados exatamente **uma vez cada**. Sem repetição por inércia/retrabalho de prompt.

TMP exclusivo `009-qa-types-4yUv5t` removido no `finally`, ausência reconferida;
`ps` read-only confirmou **zero filhos diretos residuais e zero processos marcados
pelo path owned**. Não se fez cleanup de recursos alheios. Hashes dos 27 outputs
compartilhados permaneceram idênticos; nenhum artefato novo admitido/executado.

**Memória consultada: sim** — query em `Nortrez/rls-drizzle`, somente contexto da
sessão coordenadora; reaproveitados resumo e evidências locais, sem precedente
útil adicional para TS2420. Sem Git/CodeRabbit, rede, novos agentes ou publicação.
