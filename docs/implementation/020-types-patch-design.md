# 020 — desenho mínimo do patch de typings Drizzle RC.5

**Design pronto para SM/PO/Dev; implementação e QA pendentes.** Escopo da decisão:
[ADR0013](../decisions/0013-drizzle-rc5-exact-optional-types-patch.md).
Autorização humana restrita ao patch versionado de declarações no desenvolvimento
e consumidores de teste. Nenhum comando abaixo foi executado por este desenho.

## 1. Evidência estática e transformação exata

Root inspecionado: `/workspace/operator/.local/share/opencode/worktree/a98b0a/x01-cli`.
Origem/018/consumidor externo não são destinos de escrita. WIP X01/015–017 preservado.
Node26.13.0/npm11.20.0/TS7.0.2/Drizzle1.0.0-rc.5/mysql2dev3.24.6 permanecem.

Preimages lidos dos oito arquivos físicos `node_modules/drizzle-orm/`; postimages
**calculados somente em memória**, não aplicados. Em cada linha abaixo, acrescentar
exatamente ` | undefined` antes do `;` da propriedade opcional da interface.
Preservar todos os outros bytes, LF, ordem, classes e comentários:

- `PgPolicyConfig` e `CockroachPolicyConfig`: `as`, `for`, `to`, `using`, `withCheck`;
- `PgRoleConfig`: `createDb`, `createRole`, `inherit`;
- `CockroachRoleConfig`: `createDb`, `createRole`.

São15 campos lógicos ×2 formatos = **30 edições**, não quatro nem30 por formato.
Total declarações7874→8234 bytes (+360). Exemplos:

```ts
// Antes / depois, dentro da interface correspondente:
as?: 'permissive' | 'restrictive';
as?: 'permissive' | 'restrictive' | undefined;
to?: PgPolicyToOption;
to?: PgPolicyToOption | undefined;
createDb?: boolean;
createDb?: boolean | undefined;
```

Tabela normativa SHA256, paths relativos ao root físico de Drizzle:

| Arquivo | Campos | Bytes antes→depois | Preimage | Postimage |
| --- | ---: | ---: | --- | --- |
| `pg-core/policies.d.ts` | 5 | 1163→1223 | `adbdec0762f170c76bd0e9576f71efae58a32082906a318e98e55e03959868e1` | `7ef72c8dea30a944d4d61cf7890feb428f373fc7044d91ce50e81fd73de3cd93` |
| `pg-core/policies.d.cts` | 5 | 1168→1228 | `bbede913c042479b1fde32f3aba21293241d86b2cc1f1ed05b918702dc9f9546` | `0ee827b9716e234bcb3141e4e58490c94d840b2b2de3742c1c7fc4a1b6ebf71b` |
| `pg-core/roles.d.ts` | 3 | 714→750 | `be087003112f00fe86879f7692c3d6b3aa84b9ed4436c981d4b8413f8d382967` | `4a530d44ecbe7fc7f530f3a65dc81447de03320856cab932bcbf5291904a5831` |
| `pg-core/roles.d.cts` | 3 | 716→752 | `e5f0a99a56d9b7086498fb392716f69582bfff6d85053106d27f27af856e8c46` | `9e786c0b96a544828fd55e36b0ca51ecf7ae2309a7c152fc34b1186c5dfdc0c4` |
| `cockroach-core/policies.d.ts` | 5 | 1314→1374 | `6ba1f687798b873da1275f44f7a1ee6f040a0cab3a68b1984eb3cffec56ab004` | `b87fb922a2de9238457d0ebcd40e69a1dbe0cb08853edbd5a9626d3db60d8edb` |
| `cockroach-core/policies.d.cts` | 5 | 1319→1379 | `5ac56fdcdd9b5eb87b8bcc5f2126e50dec0e7e976caf1b1b6a07a49b83587e3b` | `f484fd1b3dc3d8d55370f21644fcb10c9e4c63e8c816bed9b5fece5a1a4f2ad1` |
| `cockroach-core/roles.d.ts` | 2 | 739→763 | `59d610e7c49bb527008cba3a4f00d654949557f349c3904e240e6c1707b657cf` | `a0b7169e58e9bd91c9156fd6264f9213465c1b590d3aa7dcf73557734ee97bec` |
| `cockroach-core/roles.d.cts` | 2 | 741→765 | `e599ca07603f43c4aec71462b67d7c3e7de033563f51737ef5fe450a3007109f` | `44ec740193419a8688ef9f73f839b2fee0e3b578b91adeac8ae78a655d4273ed` |

Runtime witnesses imutáveis (não são destinos do patch):

| Arquivo | SHA256 antes = depois exigido |
| --- | --- |
| `pg-core/policies.js` | `d5e32b4c7437789a3cdbc166e3f532dd367060f22a94c9bd3ca69d246d9b297b` |
| `pg-core/policies.cjs` | `230f68e271639226006604ef825c064d02b08318d84dd42762cf5a99a8b0dae1` |
| `pg-core/roles.js` | `e0a035f558110ffb46df8558f036927dec1c02f19b81137e651b08da79302e4f` |
| `pg-core/roles.cjs` | `71a2196d7db63f168f4052e498af3dab9aa7e8aa286897a324d68781d1cccd44` |
| `cockroach-core/policies.js` | `4ac7ff50b489a42d6abb0b7ec990f9d0f44615a449141764cfbdf072d5ef5eaf` |
| `cockroach-core/policies.cjs` | `fb76486bfc0e678b75a800bea2175ebfe4788c6b493a1f6ab970ef97259d77c5` |
| `cockroach-core/roles.js` | `bf768d93a37e83b52b25f539cf432f539910a1ca35e1e1d22d56fc5313c44cdf` |
| `cockroach-core/roles.cjs` | `21b34ef85de41bb222c5f4a2082ba3488100a037e716cce98cc5061bbe79726e` |

JS/CJS estáticos confirmam campos próprios e atribuições a partir do config;
não foram executados. Maps, `sourceMappingURL`, `implements` e tipos indexados
permanecem. Não regenerar maps de dependências; registrar esse limite de navegação.

## 2. Helper standalone e contrato fechado

Criar **um** arquivo `packages/tenancy/compat/drizzle-rc5-exact-optional-types.mjs`.
Ele contém dados versionados da receita e funções read-only de inspeção,
mais a operação explícita. Imports internos do tooling podem reutilizar a
inspeção, sem executar a CLI ao importar. Somente built-ins Node; não importar
src/dist, compiler, pacote Drizzle executável ou serviço externo. Não avaliar JS
da dependência para descobrir a versão: ler seu package.json.

CLI proposta:

```text
node <helper.mjs> (--check | --apply) --project-root <absolute-local-root>
```

- Exatamente um modo e um root, sem argumentos repetidos/desconhecidos; nenhum
  default que percorra o filesystem ou procure “o Drizzle mais próximo”.
- Root canônico tem manifest e lock npm locais; target é exclusivamente
  `<root>/node_modules/drizzle-orm`. Rejeitar links, instalação duplicada/ambígua,
  versão diferente, lock entry link e resolução física divergente. Verificar
  name/version, versão no lock, URL/SRI exatos do ADR0013; preservar o lock.
- Dados da receita possuem schema fechado: `format:1`, `id`, `packageName`,
  `version`, `resolved`, `integrity`, `files` e `runtimeWitnesses`. Cada entrada
  de declaração contém somente `path`, `interfaceName`, `fields`, `beforeBytes`,
  `afterBytes`, `beforeSha256`, `afterSha256`; `fields` é lista ordenada exata de
  pares campo/linha original. Runtime witnesses contêm somente path/hash.
  O id proposto é `drizzle-rc5-eopt-v1`. Nenhum arquivo externo de overrides.
- Exigir exatamente oito paths de declarações, oito witnesses, sem duplicatas,
  traversal, path absoluto ou chaves extras. Comparar o conjunto de campos e
  linhas da interface antes de transformar, além do hash de arquivo completo.
  Não aplicar regex genérica em qualquer opcional de Drizzle.
- Cada leitura de entrada de controle/declaração é bounded a1MiB; somatório
  das oito declarações também <=1MiB. Não ler arquivo gigante antes do check.
  Hash de recipe é SHA256 de serialização determinística dos dados; registrar
  também SHA256 do helper completo para vincular o algoritmo distribuído.
- Estados: oito preimages = `PRISTINE`; oito postimages = `PATCHED`; qualquer
  mistura/desconhecido = erro. `--check` não cria lease/receipt nem escreve;
  exit0 informa o estado válido, exit1 falha. Quem exige correção precisa testar
  explicitamente `state === PATCHED`, não só exit0.
- `--apply` sobre PRISTINE valida tudo antes de escrever, transforma exatamente
  30 campos e verifica todos os hashes pós-transformação antes da promoção.
  Sobre PATCHED valida tudo e retorna `already-patched`, exit0, sem reescrever
  declarações. Não admitir “alguns arquivos já estavam bons” como idempotência.

Saída JSON fechada, uma linha, sem ANSI, comandos filhos ou execução de npm:
`format`, `recipeId`, `recipeSha256`, `helperSha256`, `packageIdentity`
(`name/version/resolved/integrity`), `stateBefore`, `stateAfter`, `action`
(`inspect/applied/already-patched`), `files` (path/bytes/hash de antes e depois),
`runtimeWitnesses`, `cleanupComplete`. `applied` só sai após verificação física
final e cleanup próprio. Falha deve terminar não zero; não imprimir recibo de
sucesso junto com cleanup incompleto. O chamador retém stdout/raw/hash e binding
ao target/run. Não gravar marcador persistente dentro de Drizzle para fingir
proveniência. O consumidor não deve confiar apenas na alegação JSON de estado.

### Segurança de filesystem proporcional

Instalação local própria, serializada e quiescente: não executar npm, compiler ou
segundo patch simultaneamente. Rejeitar plataforma sem as primitivas exigidas;
não simular `O_NOFOLLOW` com flags vazias. Suporte inicial a provar em darwin local;
não declarar Windows/Linux apenas pelo uso de Node.

1. Validar pais regulares sem symlinks, root físico, uid/ownership dos diretórios
   de destino e arquivos; `nlink===1`, sem bits especiais. Abrir para leitura com
   `O_RDONLY | O_NOFOLLOW`, confrontar lstat/fstat/realpath e identidade antes/depois
   (dev/ino/uid/gid/mode/size/mtime/ctime). Não escrever através de hardlinks.
2. Para aplicar, adquirir lease exclusiva sob Drizzle com token/identidade próprios,
   revalidar os inputs e preparar os oito postimages em staging próprio no mesmo
   filesystem. Criar somente arquivos exclusivos e bounded, preservar permission
   bits dos originais nos substitutos, reabrir e verificar seus bytes. Reter os
   oito originais para rollback; não tocar JS/CJS/maps/manifest/lock.
3. Antes de cada promoção e depois do conjunto, revalidar pais, originais ainda
   não promovidos e identidades próprias já promovidas. Toda alteração concorrente
   falha. Não sobrescrever target de identidade desconhecida; não fazer chmod no
   original para vencer permissões. Manter witness hashes idênticos.
4. Se houver falha após escrita, tentar rollback **somente** dos arquivos ainda
   identificados como substitutos próprios, usando originais retidos e verificando
   preimages. Reportar falha original e falha de rollback/cleanup, sem mascarar.
   Remover só staging/lease de ownership comprovado. Não roubar lease preexistente.
5. Oito renames não formam transação atômica. Crash/SIGKILL pode deixar instalação
   parcial/lease: próxima execução bloqueia; recuperação ocorre por reinstalação
   explícita da instalação descartável, não por reparo heurístico/reverse global.
   Nenhuma garantia contra adversário com controle concorrente dos pais.

Não construir journaling genérico, daemon, watcher, mecanismo de migration,
resolver multi-package ou recuperação automática. O custo existe apenas para
preservar integridade dos oito arquivos e impedir uso de estado parcial.

## 3. Distribuição no tgz sem API runtime nova

Alteração mínima do manifest de `packages/tenancy/package.json`:
`files: ["dist", "compat/drizzle-rc5-exact-optional-types.mjs"]`.
Não mudar pins, exports, bin, peerDependencies ou package-lock por esse motivo.
Adicionar `compat` ao escopo do lint já existente. Não adicionar scripts lifecycle.

Isso dispensa bootstrap de compiler: depois de `npm ci`, a receita do checkout
pode ser aplicada antes de compilar. No consumidor, o helper vem do **próprio tgz
instalado**, chamado por filesystem path documentado (não `require` de subpath
bloqueado por exports). Se for necessário copiar o helper para execução controlada,
a única origem é o membro já verificado da instalação, com hash idêntico e target
explícito; preferir executar diretamente sem cópia.

Não incluir sources ou scripts de teste no pacote. A autoridade de pack deve
aceitar **só esse membro adicional obrigatório**, modo0644, origin `package-input`,
com path/source iguais ao arquivo compat. Sem liberar `compat/**` genérico.
Capturar seu hash independente antes de pack e vinculá-lo ao snapshot/receipt;
não extrair do tgz para aprender o valor esperado. Import scanner do archive hoje
ignora `.mjs`: verificar também o helper `.mjs` com allowlist de built-ins e sem
imports relativos/bare/dynamic loading, sem afrouxar o scanner do dist existente.

O source standalone é input de build, **não output tsc**: adicionar o arquivo
ao `snapshot` em `type-diagnostics.mjs`; manter `expectedOutputs` e `TSFILE`
estritamente derivados de TypeScript. Nenhuma exceção de output stale/inventado.
Recheck de authority, instalação e receipt cobre helper + declarações corrigidas.
Novo tgz/authority/freeze são necessários; R8 não os certifica.

## 4. Deltas precisos de tooling e admissão

| Arquivo existente | Mudança requerida, sem reescrever subsistema |
| --- | --- |
| `scripts/type-diagnostics.mjs` | `installation`: verificar identidade PRISTINE/PATCHED fechada, incluir oito declarações/witnesses e recipe/helper hashes. Preservar duas hashes `singlestore/*` upstream. `snapshot`: incluir compat. Caminho corrente `nativeCheck` exige PATCHED e resultado CLEAN; exibir estados/exits verdadeiros. Manter parser/oracles/waiver de contraprova. |
| `scripts/compile-checked.mjs` | `prepare` corrente exige PATCHED e full/target/emitter CLEAN/native0, não apenas `!== BLOCKED`. Em CLEAN, emitir com `noEmitOnError:true`, mantendo overrides de emissão separados. Receipt/checks de freshness incluem identidade corrigida; mensagens condicionais, sem “not strict PASS” falso sobre native0 nem PASS global. Preservar negativo16, inventário, lease e finalização do bin. |
| `scripts/checked-tooling.test.mjs` | Preservar testes sintéticos dos waivers. Atualizar fixtures para incluir compat nos inputs e isolar qualquer mutação de Drizzle; a fixture atual usa symlink para node_modules do workspace: **nunca aplicar patch nela**. Nova contraprova exige instalação/cópia física descartável própria. |
| `scripts/run-consumer.mjs` | `capturePackAuthority`: capturar o membro compat fechado antes de pack, exigir presença no snapshot e revalidar bytes/ownership em recheck; manter produtor único de authority. |
| `tests/support/installed-consumer.ts` | `decodePackAuthority`/archive inspector: admitir somente membro compat exato. Após install+ci normais e verificação do tgz, verificar upstream, executar helper instalado com target explícito, verificar postimages/witnesses e reter recibo/raw. `verifyInstalledCompilerPins` conhece estado esperado, versão/URL/SRI/ausência de duplicata e oito hashes; não aceitar `pre OU post` por arquivo. Snapshots de compilação começam **após** patch e permanecem idênticos até fim. Gates atuais exigem CLEAN, sem mudar classifiers históricos nem negativos23+11. |
| `tests/installed-consumer.integration.ts` | Validar patch proof e novos hashes de modo independente no caminho CLEAN Drizzle, incluindo `.d.cts` fora do grafo ESM. `checkRetainedEmissions` confronta inputs completos/postimages/witnesses/recipe/helper e raw receipts; não basta `admission:CLEAN`. Manter branch histórica upstream/waiver e otimização R8 `ownFields/ownField`. |
| `tests/package-content.test.ts` | Units reais de helper presente/ausente/adulterado, authority, pins, patch proof/retained re-selados e CLEAN versus histórico. Nenhum compartilhamento do oracle esperado com o produtor. |

Paths da tabela são relativos a `packages/tenancy/`. Acrescentar tipos e comando
de patch no schema de report somente onde necessários para reter facts verdadeiros;
atualizar em conjunto produtor/validador/unit. Não classificar a invocação do helper
como `TYPES` só porque usa Node. Mudanças estritamente aditivas de evidência precisam
de schema discriminado para conservar a leitura das provas históricas R7/R8; não
tornar campos novos opcionais a ponto de aceitar CLEAN atual sem prova do patch.
Pode-se manter envelope histórico e usar proof próprio versionado vinculado por
hash/run/scope; não há necessidade de redesenhar o protocolo instalado inteiro.

`classify`/`classifyInstalledCompiler` já reconhecem zero diagnósticos/native0;
`readLibraryG3` já lê CLEAN. Usar essas branches, não inventar saída verde.
O checker instalado exige `noEmitOnError:true` para CLEAN, inclusive no emitter;
o local hoje força `false` na emissão: ajustar esse ponto para o novo caminho.
Os textos e receipts devem distinguir compilação estrita do recorte, resultado
dos testes e compatibilidade geral. Não chamar compiler versão diferente nem
neutralizar diagnósticos com parser/regex.

Core-only não invoca helper, não exige mysql2 e preserva seu root desacoplado.
Não alterar templates hash-pinned só para adicionar hook: runner chama o helper
após `ci`. Se surgir necessidade real de mudar template, usar emenda versionada
e independente como ADR0010, jamais autoaprender hashes ou editar archives.

## 5. Contraprovas e cobertura novas, sem remover as existentes

### Offline/unit (sem banco)

Criar `scripts/drizzle-rc5-types-patch.test.mjs`, usando o helper real e fixtures
owned. Fixtures de bytes têm oracle independente da tabela, não geram o expected
invocando a transformação sob teste. Cobrir:

1. Oito preimages→oito postimages exatos,30 mudanças, witnesses/mapas/outras
   declarações intactos; segunda aplicação idempotente, sem alteração de bytes.
2. Versão/URL/SRI errados, pacote homônimo, cópia duplicada/lock link, receita com
   chaves/paths/campos desconhecidos, preimage com um byte alterado, só alguns
   postimages, arquivo faltante e JSON inválido/oversize: rejeição antes de escrita.
3. Symlink de leaf/pai, hardlink, owner/identidade substituídos, lease concorrente,
   arquivo não regular, limite1MiB, falha de promoção/rollback/cleanup e retorno
   não zero preservado. Fault injection privada de filesystem, nunca flag pública
   para ignorar validações; verificar teardown dos temporários pelo ownership.
4. Witness JS/CJS alterado bloqueia. Mutantes de proof re-selados e `CLEAN` forjado
   sem postimages/recipe/helper/raw não passam no validador independente.
5. Não alterar source dos negativos nem tolerar erros novos. Positivos aceitam
   undefined explícito só nos campos autorizados; negativos rejeitam string onde
   boolean/SQL é esperado, enums inválidos e undefined em contrato EOPT não alterado.

Incluir o novo teste `.mjs` no `test:tooling` existente junto com
`checked-tooling.test.mjs`. O `npm test` atual não descobre esses scripts: QA roda
`test:tooling` uma vez em adição aos gates, sem rodar cada arquivo outra vez.

### Contraprova compiler real em instalação descartável

Adicionar fixture/runner tooling focado, sem DB, acessível na mesma rodada
`test:tooling`. **Não despatchar o node_modules do workspace** para criar baseline.
Usar instalação física owned de RC.5, TS7.0.2 e mysql2dev3.24.6 já autorizados,
lock/SRI/compiler exatos e sem symlink para dependência compartilhada.

- Na **mesma fixture Nest/Drizzle**: antes de aplicar, comprovar os quatro TS2420
  ESM exatos (paths/posições/code/message/multiplicidade), native1; aplicar o helper
  explícito e obter os mesmos source/config/compiler/graph roots, zero diagnósticos
  e native0. Reter logs integrais e before/after; a única diferença de inputs da
  dependência deve ser os oito arquivos da receita. Se a fixture não puxar ambos
  os dialetos, importar seus tipos explicitamente; não anunciar quatro sem medi-los.
- Fixture `.cts` type-only com imports Drizzle por caminho público, TS NodeNext e
  flags rigorosas, comprova resolução física dos quatro `.d.cts` e CLEAN após patch.
  Caracterizar o baseline CJS real, sem emprestar a projeção ESM por suffix match.
  Isso testa declarations CJS de Drizzle, **não require da biblioteca**.
- Rodar positivos e negativos específicos da correção; manter removed/repaired e
  TS2578 de todos os16/23/11 existentes. Com upstream0, totais das perturbações
  instaladas são23 e11, não27 e15; cada uma ainda deve terminar native1. Não somar
  os dois conjuntos como se tivessem sido perturbados juntos.
- Unknown bytes/patch desativado continuam erro/baseline upstream, nunca CLEAN
  por falta de output. Native stderr/signal/truncamento continuam bloqueadores.
- Teardown da fixture e subprocessos no finally, com ausência física verificada.
  Não utilizar cleanup amplo nem apagar lease de outra execução.

### Pacote instalado — necessário porque o tgz muda

Consumidor e exemplo usam o mesmo novo tgz, instalado normalmente fora do repo,
sem injeção de fonte local/receipt antigo. Após `ci`, antes do snapshot de compiler,
helper instalado transforma PRISTINE→PATCHED; registrar oito hashes e witnesses
iguais, manifest/lock inalterados e patch proof ligado ao pacote e run.

Obter CLEAN/native0 reais em G3, G5 checker/emitter, core-only/Nest/example;
preservar `noEmitOnError:true`, graphs/TSFILE/inventários/outputs e negativos.
Executar o conjunto instalado **152 casos existentes**, incluindo64 X01 e os
quatro faults de protocolo, nos dois modos. Não reduzir para smoke só porque o
patch é type-only: distribuição, autoridade e branches de finalização mudaram.
As chamadas normais independentes `assertInstalledReport` e
`checkRetainedEmissions` precisam concluir e entry/wrapper terminar0, com
childExit0/groupEmpty e cleanup físico. Não inferir native0 apenas dos casos PASS.

Snapshots amplos antes/depois do patch devem demonstrar que **nenhum outro arquivo
de Drizzle** mudou, além dos oito permitidos; os oito witnesses são checagem
adicional, não substituto dessa prova. Comparar também os membros de runtime
dist root/Drizzle/Nest/CLI com R8: nenhuma mudança de produto é esperada. A presença
do helper e mudança do manifest do pacote produzirão nova identidade do artefato;
não exigir hash novo de cada JS de produto nem alterar outputs para forçar diferença.

## 6. Ownership recomendado — no máximo três lanes

Esta etapa não despacha agentes. Para a implementação, preferir **um Dev
sequencial** para evitar conflitos em tooling compartilhado. Se houver motivo
para dividir, os limites máximos são:

1. **Patch + G3 + pack authority:** compat/helper, teste mjs novo, scripts
   type-diagnostics/compile-checked/checked-tooling/run-consumer e manifest tenancy.
   Dona única do recipe/CLI contract e inclusão no snapshot/pack. Sem runtime src.
2. **G5 + evidência independente:** support/installed-consumer.ts,
   installed-consumer.integration.ts e package-content.test.ts. Uma única dona
   desse trio: não separar produtor/validador em writers simultâneos nos mesmos
   arquivos. Oracle independente significa dados/checks independentes, não exige
   agente extra. Reusar contrato fechado da lane1; não mudar recipe por conveniência.
3. **Coordenação/documentação:** story020, ledger, README/compatibility/architecture,
   orientação AGENTS e guia corrente quando autorizados pelo coordenador.
   SM/PO validam ACs/ordem; coordenador é o único escritor do registro.

QA é leitura/execução independente após fan-in, não quarta lane de autoria nem
aprovação do autor. Se usadas lanes1/2, fechar contrato antes do despacho. Cada
prompt deve conter paths, ACs, comandos esperados, saída e parada. Não criar
worktree/delegação ou alterar ledger dentro desta tarefa de desenho.

## 7. Uma rodada de QA e critérios de parada

Autor **não executa gates**. Depois da implementação integrada, QA congela inputs,
revisa diff e aplica explicitamente o helper (não é gate automático). Sequência
proposta, cada linha em execução separada com raw/exit/identidade/cleanup retidos:

```sh
node packages/tenancy/compat/drizzle-rc5-exact-optional-types.mjs --check --project-root "$PWD"
node packages/tenancy/compat/drizzle-rc5-exact-optional-types.mjs --apply --project-root "$PWD"
npm run lint
npm run typecheck
npm run test:tooling
npm test
npm run build
npm run test:consumer
npm run test:example -- --artifact /ABSOLUTE/PATH/TO/THE/SAME/NEW.tgz
```

Interface conferida em `run-consumer.mjs`/`run-example.mjs`: consumer sem argumentos;
example exige `--artifact <absolute.tgz>`; não existe flag pública `--authorized`.
As duas últimas linhas exigem o ambiente hermético já usado em R8: HOME/TMPDIR
próprios sob o diretório aprovado de OpenCode, PATH absoluto com o Node pinado,
sem PG/DATABASE_URL/NODE_OPTIONS/NODE_PATH/secrets herdados; preservar os checks
de `prepareInstalledEnvironment`. Não invocar esses runners em ambiente
ambíguo nem remover suas validações para aceitar o shell corrente. O path de
artifact acima é placeholder de planejamento, não valor para executar nem
autorização para segundo pack. Usar Node26.13.0/npm11.20.0 físicos já estabelecidos.
Tooling cobre contraprovas de patch; test cobre units; build/consumer/example
produzem receipts e evidência instalada atuais. Não repetir `pretest` manualmente:
o lifecycle de `npm test` já o executa. Gates reaproveitam o mesmo freeze, nunca
receipts stale. Nenhuma execução DB/PG é autorizada por **esta tarefa de desenho**;
na implementação, QA deve usar somente recursos descartáveis já autorizados no
escopo herdado, sem provisionar recurso externo novo.

Reusar R8 doctor162/PG53 e demais provas que não dependem dos deltas de tooling;
não repetir suites locais DB só para contar execução. Se source/runtime de produto
mudar ou surgir finding ligado a RLS, reavaliar o impacto e a necessidade de teste
específico; não expandir silenciosamente o patch. Nova rodada apenas por finding
ou mudança posterior; falha de parser/coleta é instrumentação, não defeito RLS.
Reanalisar raw válido antes de reexecutar runtime.

Critério de aceite para futura story020:

- [ ] Receita versionada/reproduzível aplica somente30 campos/oito paths e bloqueia
  drift/partial/unknown; rollback/idempotência/cleanup têm evidência real.
- [ ] CLI/helper explícito no tgz; sem hooks, novos exports/deps/pins ou runtime JS
  alterado. Invocação no consumidor não depende do checkout.
- [ ] Contraprova PRISTINE reproduz os quatro TS2420 e PATCHED elimina-os na mesma
  instalação/source/compiler/config; grafo CJS `.d.cts` validado separadamente.
- [ ] Lint0, typecheck native0/CLEAN, full/target/emitter0, negativos16 e23+11
  preservados; flags/configs rigorosos e recibos íntegros.
- [ ] Mesmo novo tgz nas duas instalações,152 casos/64 X01/quatro faults preservados,
  validators normais e finalização0; G3/G5 CLEAN dependem dos postimages comprovados.
- [ ] Artefatos/históricos R1–R8 e evolução015–017 imutáveis; docs correntes citam
  prova nova e distinguem patch aplicado de upstream original. QA independente.

Parar este desenho aqui: nenhum checkbox representa implementação ou aprovação.
Pendências de licença/publicação e compatibilidade geral não desaparecem com CLEAN.

## 8. Histórico, fontes e limites desta execução

Não editar resultados R1–R8, hashes, archives, ADRs anteriores, stories encerradas
ou receipts para fazê-los parecer CLEAN. Futuro ajuste documental deve adicionar
precedência ADR0013 aos textos **correntes** que proíbem patch, mantendo o passado
como snapshot. README/compatibility só anunciam CLEAN depois da QA desta correção;
fora de ambiente com receita aplicada, o upstream RC.5 continua reproduzindo erros.
Nenhuma promessa de suporte global TypeScript/CJS/Drizzle/Nest nasce deste design.

Consultados: memória do projeto (briefing/handoffs/query, sem consumir handoff do
coordenador), ADR0010, QA R8 e arquivos locais listados. Herdado do coordenador:
documentação Drizzle RLS e TypeScript EOPT via grounded-docs. Consultas adicionais
grounded-docs: [Node.js26 fs](https://nodejs.org/docs/latest-v26.x/api/fs.html)
(`O_NOFOLLOW`, fstat/rename e escrita por FD) e
[npm11 files](https://docs.npmjs.com/cli/v11/configuring-npm/package-json#files).
Documentação de linha major não equivale a teste em26.13.0/npm11.20.0.
Não houve busca de outra release Drizzle nem investigação RLS repetida.

Uma execução de arquitetura, motivo: decisão nova de patch explicitamente
autorizada. Somente read/search/hash/git-readonly e escrita destes dois documentos;
nenhum subagente, compiler/npm/test/runtime/DB/benchmark. A conferência de hashes
calculou postimages em memória, **não alterou node_modules**. Sem aprovação própria.
