# Contrato CLI — X01 e histórico da Etapa 2

## Adendo vigente X01/story021 — contrato de06/11, numeração reconciliada07/11/2026

[Story canônica021](../stories/021-cli-expansion-x01.md), antiga019/CLI nesta
worktree. Desenhos, pareceres e artefatos `019-cli-*` preservam a identidade histórica.

`init`, `check`, `probe`, `indexes` e `batch` estão implementados no mesmo pacote/bin,
com schema3 somente para os novos comandos. Exits0–5 preservados;6 vale apenas para
publicação init parcial e subset batch interrompido por deadline. Legado1/2 não muda.
Contratos fechados: [ADR0012](../decisions/0012-cli-expansion-x01.md) e
[desenho019](../implementation/019-cli-expansion-design.md). Uso e exemplos:
[entrega019](../implementation/019-cli-expansion-delivery.md).

Init/check são offline, nunca aplicam SQL. Probe é opt-in READ ONLY com contexto
LOCAL/oracle independente e guards prévios; indexes é catálogo/advisory; batch
somente targets explícitos limitados, sem descoberta/SQL/callback executável.
Os testes source/PG e32 casos X01 por instalação passaram no recorte aprovado pela
[QA R8](../qa/019-cli-expansion-x01-review-r8.md): **PASS local experimental**,
com32 X01+12 legados por modo, quatro faults de protocolo observados e término
normal0 de consumidor/exemplo após validação independente das emissões.
Não é TSC strict PASS, suporte geral ou autorização de publicação. R5 CONCERNS e
R6/R7 FAIL permanecem históricos, não reclassificados pelo resultado posterior.

As menções abaixo a “futuro”, “proposto” e partial6 não implementado descrevem a
baseline anterior, preservada para proveniência; não substituem este adendo X01.

Este documento preserva o desenho da Etapa2 abaixo. CLI013 foi implementada e
recebeu QA delimitado no repositório; bin instalado não é prova herdada. O estado
**AUTHORED_PENDING_QA** da autoria016/017 é histórico, não o estado vigente. Origem:
P3-M-P3-01…14, F07/F08 da [disposição](scope-and-sequencing.md) e
[revisão security](security-review.md). Runtime não depende da CLI.

**Estado vigente — 06/11/2026:** [Q7 doctor016](../qa/016-doctor-golden-fixes-review.md)
validou450 units e61 fixtures reais/63 testes nas lanes Alpine/Debian capturadas;
[QA014 instalada](../qa/014-cli-final-validation.md) validou12 casos CLI por lane
no bin real do mesmo tgz, com V1/V2, drift/unknown e SIGINT após startup/native5.
O [fechamento conjunto](../qa/001-015-017-closure-review.md) reconciliou as fontes
e esses alcances. Não houve novo trace SQL integral, contador de execução de função
custom ou cancelamento V2 conectado-after-auth determinístico. O endpoint inerte
de startup não prova autenticação/SQL; builds/expressões desconhecidos continuam
unsupported/inconclusive. Não é auditoria SQL universal ou publicação.

## Adendo vigente016/017 — InventoryV2

- V1 continua com `version:1`, schemaVersion1 e bytes/enums013. Dispatcher escolhe
  versão explícita; não tenta formatos até algum passar. Erro anterior a inventário
  válido continua schema1. Exits implementados0/1/2/3/4/5; partial6 abaixo é somente
  proposta histórica de expansão, não comando/exit anunciado do recorte atual.
- Root V2 tem exatamente `version:2,dimensions,runtimeRole,schemas,emptyIntent,tables`.
  dimensions usa mapas lógicos `{settingKey,type:'text'|'uuid'|'uuid[]'}`.
- Shared exige schema/name/scope/justification. Protected exige schema/name/scope,
  bindings/forceRls/policy. Binding `{dimension,column,columnType,requireNotNull}`
  vincula intenção a coluna, sem SQL/callback arbitrary. Identidade sem tenant é
  **protected** e não shared.
- Policy `{profile:'pg18-context-v2',command:'all',mode:'permissive',roles:[runtimeRole],using,withCheck}`.
  Folhas `eq` escalar e `memberOf` UUID[]; allOf ordenado2–16 sem nesting. Cada
  binding aparece exatamente uma vez em cada cláusula. Parser aceitar allOf4–16
  **não** significa reconhecimento pelo matcher inicial de2/3.
- Documento V2 válido usa `schemaVersion:2`, check `inventory-v2` e a estrutura/
  códigos/privacidade013. Inventory-only conformant só comprova validação do JSON,
  não catálogo/policy reconhecida. Finding prevalece sobre unsupported/inconclusive;
  cleanup falho impede sucesso e cancelamento preserva o caminho próprio.
- Doctor continua read-only, sem executar policies/funções custom, seed, DML ou
  probes de negócio. Identidade exata da lane e guards metadata/deps precedem
  `pg_get_expr`; sem equivalência SQL universal, regex de normalização ou expected
  gerado do catálogo-alvo. Builds/gramáticas não observados permanecem unsupported.
- Coerência privada entre definição TS e inventário exige GUC/tipo iguais e todas
  as dimensões usadas required no perfil de tabela/operação fixado pela aplicação;
  arrays dependentes deny. CLI não importa a configuração TS, não autentica e não
  seleciona perfil a partir do inventário.

Exemplo de intenção subject-only (não captura observada, não resultado doctor):

```json
{"version":2,"dimensions":{"subject":{"settingKey":"app.user_id","type":"uuid"}},"runtimeRole":"app_runtime","schemas":["public"],"emptyIntent":false,"tables":[{"schema":"public","name":"identities","scope":"protected","bindings":{"subject":{"dimension":"subject","column":"user_id","columnType":"uuid","requireNotNull":true}},"forceRls":true,"policy":{"profile":"pg18-context-v2","command":"all","mode":"permissive","roles":["app_runtime"],"using":{"op":"eq","binding":"subject"},"withCheck":{"op":"eq","binding":"subject"}}}]}
```

Comandos instalados do recorte usam **o bin real do mesmo tgz/digest**, sem npx ou
homônimo remoto: `tenancy-internal inventory --inventory <json> --json` e
`tenancy-internal doctor --inventory <json> --connection-env <nome> --json`.
Segredo/DSN nunca em argv/output; somente endpoint owned descartável nos testes.
Capturas Debian/gnu e templates exigem as evidências Q7 próprias acima; não são
aprovados somente pela descrição deste adendo.

### Autoria instalada I2 — histórico anterior à execução

O runner da017 agenda `K-INVENTORY-V2` e `K-CONTEXT-V2` sobre a fixture owned
contextual com cinco tabelas protected: identidade sem tenant, eq text/uuid e
memberOf em allOf ordenado. Exige schemaVersion2, escopo exato e checks anunciados;
uma validação inventory-v1/schema1 não satisfaz esses casos.
`K-CONTEXT-V2-UNKNOWN` usa outro cluster owned com o case fechado shadow-function,
para observar metadata/identidade desconhecida sem executar a função/policy.
Espera exit4/unsupported ou inconclusive, jamais conformant.

O positivo `K-CONTEXT-V2` só recebe PASS se o CLI instalado realmente produzir
exit0/conformant. Se a lane ainda não tiver identidade/captura admitida, um
exit4 correspondente é preservado como **INCONCLUSIVE**, não aprovação. Isso
mantém a entrega agregada não pronta. O PASS de um negativo unknown só demonstra
recusa naquele caso e não amplia o conjunto de templates/builds suportados.
ColetaD2 e QA decidem o suporte efetivo; nenhum resultado foi fabricado pela autoria.

## Recorte inicial e expansão (histórico)

Inicial U07: validação de inventário e `doctor` de catálogo read-only/single target,
com argv/saída estritos. `init`, `check` de artefatos, probes A/B, batch, prompts e
índices avançados são expansão X01, não requisitos ocultos do primeiro artefato.
Nome do binário é provisório até definição do pacote; os nomes de comandos abaixo
descrevem comportamento, não compatibilidade de flags com a referência.

## Inventário JSON versionado

Entrada declarativa JSON, sem importar/executar TS, `drizzle.config.ts` ou `.env`
automaticamente. Campos do contrato v1 proposto:

- `version: 1`, `settingKey`, `tenantIdType: 'text' | 'uuid'`, `runtimeRole`.
- `schemas`: universo físico explicitamente coberto; fora dele é fora de escopo.
- `emptyIntent`: só permite inventário vazio quando true e declarado pelo operador.
- `tables`: entradas únicas por `(schema, name)`, com `scope: 'tenant' | 'shared'`.
- Entrada tenant: `tenantColumn`, `tenantColumnType: 'text' | 'uuid'`,
  `requireNotNull`, `forceRls` e referência ao perfil de policy suportado.
- Entrada shared: justificativa explícita, não inferida do SQL sob análise.

Identificadores são campos separados, não strings `schema.table` partidas por
regex. Entrada/versão/tipo desconhecido, duplicata, contradição ou coluna ausente
invalidam o inventário; não geram healthy de cobertura zero. Catalogação compara
todas as tabelas regulares do universo declarado e lista não classificadas.
Views, partitions, domains e policies custom são unsupported até perfil/lane própria.

`tenantIdType` descreve identidade canônica runtime; tipo físico por coluna precisa
ser coerente com o template aprovado. UUID canonicamente igual não forma fixture
A/B distinta. Inventário não prova que o operador listou todos os schemas sensíveis.

## Conexão e comportamento de doctor

Conexão só após validação do comando e consentimento de execução. Seleção explícita
de uma variável de ambiente pelo nome (flag proposta `--connection-env NAME`), sem
fallback automático a `DATABASE_URL`, DSN em argv ou leitura de `.env`. Nunca
imprimir seu valor. Credencial é da role runtime, não admin. Uma sessão dedicada
não pertence ao pool da aplicação e é encerrada em todos os caminhos.

Consultas de catálogo são revisadas, read-only e delimitadas ao inventário. Inspecionar
roles atuais/de sessão, memberships recuperáveis, ownership, policies aplicáveis,
ENABLE/FORCE, grants e drift de chave/tipo. Metadado inacessível ou contrato custom
incompreendido → inconclusive/unsupported, não seguro nem pedido de superuser.

Probes A/B de leitura são modo futuro explicitamente separado, em transação READ
ONLY dedicada, sem seed/DDL/DML nem funções arbitrárias. Sem fixtures/oráculo
suficientes, não concluir isolamento. Testes de escrita e falhas pertencem ao
harness novo descartável, nunca ao `doctor` apontado a um banco do consumidor.

## Saída e exit codes v1 propostos

JSON contém `schemaVersion`, `command`, `status`, `scope`, `checksExecuted`,
`findings`, `limitations` e resumo sem dados privados. Findings usam código estável
e identificador de objeto minimizado conforme política; não incluem DSN, tenant,
principal, SQL/params brutos ou erro aninhado completo.

| Código | Estado | Significado limitado |
| --- | --- | --- |
| 0 | `conformant` | Checks executados conformes no universo/perfil declarado, não certificação de segurança. |
| 1 | `findings` | Unsafe/drift detectados pelos checks anunciados. |
| 2 | `usage-error` | Input/argv/inventário inválido antes de conectar/gravar. |
| 3 | `execution-error` | Falha operacional; erro sanitizado, sem resultado falso. |
| 4 | `inconclusive` / `unsupported` | Evidência insuficiente ou superfície fora do contrato. |
| 5 | `cancelled` | Cancelamento explícito, sem completed falso. |
| 6 | `partial` | Expansão de geração executou apenas parte do plano; não anuncia par coerente. |

Flags desconhecidas/duplicadas são erro; não aceitar `--dry-run=false` como licença
para ignorar preview. JSON anunciado vai em stdout; stderr recebe diagnóstico
sanitizado, sem prefixos misturados ao JSON. Help é exceção explícita de saída
textual/exit0, inclusive com `--json --help`; esse caso exige contract test.

## Geração/check futuros

`init` planeja todos os artefatos antes de gravar, não conecta ou aplica SQL. Dry-run
não grava. Destinos existentes, symlinks, overwrite, recusa e falha no segundo
arquivo precisam de política testada; não prometer atomicidade multi-arquivo que
dois renames não garantem. O resultado parcial deve ser distinguível.

`check` valida manifesto/perfil e artefatos reconhecidos. Não é o `drizzle-kit check`,
não infere shared de SQL e não afirma equivalência semântica de SQL arbitrário ou
“safe to execute”. Arquivos/trechos não analisados permanecem explícitos.

## Aceite antes de implementação anunciada

Contract tests cobrem toda tabela de saída, invalid argv sem efeitos, secrets
sintéticos em erro quoted/nested, inventário vazio/omitido/multischema/duplicado,
role rebaixada e membership recuperável, permissive ampla, policy desconhecida,
catálogo sem permissão e cleanup em cancelamento/falha. Somente após esses testes
e o artefato instalado o contrato pode ser anunciado como implementado.
