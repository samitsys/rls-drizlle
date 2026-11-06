# 013 — Execução CLI/PG pós-fixes FINAL

**Resultado: `SCOPED_EXECUTION_PASS_NOT_QA`.** Execução autoral independente dos
resultados antigos, não aprovação da própria story, G6/Done ou garantia de
isolamento da biblioteca011. Nenhum registro OLD/QA/story/source foi editado.

Janela real UTC: **2026-11-05T01:18:54.197Z–01:20:43.669Z**.
Motivo da nova rodada: alterações efetivas de metadata/predeparse, classificação
de comandos e cleanup de inventário. Uma rodada37 no novo freeze, sem repetição
de PG010/004, host11, offline98 ou unitários119/37/30 executados por outro QA.

## Freeze e grafo efetivamente compilado

Snapshot físico privado: `qa013-postfix-pg-uksKO5` sob TMP aprovado OpenCode.
**18 inputs TS,230 arquivos no programa**, derivados das fontes/imports reais:
nove sources CLI, seis arquivos de testes e três helpers transitivos. Nenhum
input real removido; os seis arquivos de testes entram no compile, mas somente
o runner explícito `doctor.integration.js --connected-only` é executado.

| Source | SHA-256 |
| --- | --- |
| `src/cli/policy-profile.ts` | `761e502e7e4308ebb00b3da3ebb3653a582af4f766925e5cccdb539bf46a0d9b` |
| `src/cli/index.ts` | `d15d4f277702029309555c01c64ff43b459a7190985926e91a58bf916043a939` |
| `src/cli/inventory-cleanup.ts` | `8e28801c50c0d3b60faa03c4aed0b72f6e4e978b4ede3729aa269845cbc0cc3c` |
| `src/cli/catalog.ts` | `a7b4631c33cd4be25ca429f6e668244295c66ddfa18117d49d59d027e5199058` |
| `src/cli/doctor.ts` | `a651fe8059fec193a676b07c70f8b2c9e193fc4d59782ceabfa11d69bb0acb80` |
| `tests/support/postgres-harness.ts` | `773ad2ac3ad93558801621cdb83fb5b27995178c42faa4fc8307ee6e656dba9a` |
| `tests/support/rls-fixture.ts` | `58f87875ae2d77a8c1255f985de85138364e8d4cd7544dce74765dd2f1224aae` |
| `tests/doctor.integration.ts` | `4791c50c907f9ed322e03ba3106f0edca7a7be6d3f85555426ff243e16b0d6ec` |

Paths relativos a `packages/tenancy/`. Todos os hashes integrais, incluindo os
18 TS, manifests/lock/base/SQL/JSON, estão no novo JSON (`sourceHashes`). Desta
vez são **bytes atuais congelados**, não reconstrução do harness histórico.
O unit profile atual é7a015864, transferido/aplicado por outro owner; não foi
alterado ou executado aqui. Os três literais e IDs Data continuam intactos.

Node **26.13.0**, TypeScript **7.0.2**, pg/@types **8.23.1**.19 vendors reais
copiados fisicamente, versões concretas e árvores primárias verificadas. Base
integral herdada; overrides só `rootDir`, `outDir`, lista focal real. Flags
`strict`, `exactOptionalPropertyTypes`, `noEmitOnError` true, `skipLibCheck` false
e demais flags da base preservados e conferidos em `--showConfig`.

**Tsc nativo exit0, zero diagnósticos antes de importar helpers emitidos ou
executar CLI/PG.** Sem waiver G3, TypeStrip/VM/ts-node, patches de produto, shims,
install, source candidato011, compile/gate/clean/output compartilhado. Roots do
QA-A paralelo não foram usados. G3 global/sete tuplas e G4/G5 não são este gate.

## Comandos e bytes recuperáveis

Driver autoral novo:
`docs/implementation/evidence/013-postfix-pg-driver.mjs`, SHA-256 executado
`5e15be5c1a6555d55d3156595e795b1b7130b54ceeb2c72ef59152e7860fbfd4`.
É JS normal de supervisão, não transpiler de TS. Não importa produto/helpers
antes do gate nativo. Recusa sobrescrever evidência existente, salvo a retomada
estritamente limitada ao preflight sem qualquer tsc/runtime anterior.

Wrapper Python chamou o Node absoluto com session/process group próprio e
aguardou `communicate`; a execução admitida foi:

```sh
"$NODE26" --check docs/implementation/evidence/013-postfix-pg-driver.mjs
"$NODE26" docs/implementation/evidence/013-postfix-pg-driver.mjs --resume-preflight
```

Dentro do snapshot `$S`, após cópias físicas:

```sh
"$NODE26" --version
"$NODE26" "$S/node_modules/typescript/bin/tsc" --version
"$NODE26" "$S/node_modules/typescript/bin/tsc" -p "$S/doctor013.tsconfig.json" --showConfig
"$NODE26" "$S/node_modules/typescript/bin/tsc" -p "$S/doctor013.tsconfig.json" --pretty false --listFiles
DOCTOR013_PROD_MAIN_SHA256=5c533a94f0048ca9f027717596cc4ca71dbade9c6fbbc8b3db07863286ebc692 DOCTOR013_HOST_FIX_SHA256=58f87875ae2d77a8c1255f985de85138364e8d4cd7544dce74765dd2f1224aae "$NODE26" "$S/packages/tenancy/.test-dist/tests/doctor.integration.js" --connected-only
```

`$NODE26=/Users/satanare/.nvm/versions/node/v26.13.0/bin/node`. Cinco comandos
saíram0, stderr vazio, sem deadline/resgate. PIDs/PGIDs:97292,97293,97298,97299,97354;
supervisor97288 saiu0. Native stdout SHA
`19f3f8817e949cc8345c853bca087f6071dbb6dc9eb2f17604124482829ba5a4`;
runner stdout SHA `fb1089694d704477ec53c49ee0d5043e5a49f819f690274811b71c5bc3cc7079`.

O JSON novo preserva `commands[].argv/cwd/stdout/stderr` integrais com bytes/SHA,
config efetiva e `programFiles`. O reporter direto do runner foi spec, não TAP:
o raw original está mantido, sem rerun para trocar formato. Frontier guarda cada
stdout/stderr público inteiro, PID/PGID, observações de protocolo e hashes. Não
depende de storage gerenciado nem TMP sobrevivente. As invocações frontier são
reconstruíveis pelo driver congelado: Node/main emitido + `doctor --inventory
<frontier-profile.json> --connection-env OWNED_FIXTURE_PG --json`, com as únicas
variantes de argv B18 identificadas abaixo; essa reconstrução é rotulada no JSON,
não inventada como log bruto de spawn. DSNs somente em env sintético, nunca argv.

Limite de retenção de argv: no runner congelado37, os flags e nomes de perfil são
reconstruíveis do source e das41 tuplas, mas os paths aleatórios completos dos
inventários por caso não foram serializados. Não se afirma histórico bruto de
argv de cada um desses41 spawns; não repetir a matriz apenas para repor esse dado.

## Rodada37 pós-fix — observação atual, não OLD

**37 fixtures novas,38/38 testes contando o parent,0 fail/skip/todo/cancelled**.
41 invocações CLI reais:4×0,19×1,17×4,1×3. Preservados os oracles originais e
os resultados mixed finding+unsupported; nenhum negativo foi conformant.

- Baseline TEXT, UUID quoted, key override e membership reversa: exit0.
-19 drifts conhecidos: exit1;16 casos não conclusivos: exit4.
- Login real com senha errada: exit3; perfil desconhecido: exit4.
- Duas sessões próprias no baseline, PG PIDs **137/138**, conferiram independentemente
  seis policies, tipos/OIDs, dependências, built-ins, versão/build/collation e os
  três literais Data antes do primeiro positivo. Capturas completas preservadas.
- JSON v1/uma linha, checks/limites, stderr constante e canários verificados pelo
  runner congelado. Nenhuma adaptação de expected/reason para passar a matriz.

Os37 casos **não** constituem reprodução PG de duas policies disjuntas `r+a`, que
não existe na union Data. Esta lane não duplica119 unitários nem fecha o finding
por conta própria: o QA independente pós-APPLY é responsável pelo componente.

## B18–B21 —16 cenários adicionais em uma fixture baseline owned

Uma única fixture adicional consumiu `configureDoctorCase('baseline')` uma vez.
O produto só recebeu o endpoint runtime derivado de `fixture.endpoint()`, via
proxy TCP loopback finito de ownership próprio. Não houve SQL administrativo
genérico, `pg_cancel_backend`, função custom, `.env`, alvo externo ou monkey-patch.

O proxy não reescreve campos do protocolo nem fabrica ErrorResponse: encaminha
frames reconhecidos byte a byte. Descarta auth/SCRAM, secret key e DataRow; registra
nomes de startup, PID backend, nomes/hashes de SQL permitido, ordem, contagens e
comprimentos de binds, **não seus valores**. Autorização explícita desta lane
substitui a restrição histórica que impedia essa observação TCP.

### B18 — zero accepts no endpoint selecionado

Cinco listeners abertos durante cada lifetime completo do CLI: help0, JSON de
inventário inválido2, flag desconhecida2, `--connection-env` duplicado2 e env
selecionado ausente2 com DATABASE_URL apontando ao proxy owned. **Todos0 accepts
e0 conexões upstream**, fechamento de listener confirmado após `child.close`.
Help continua exceção textual, os demais JSON v1/diagnósticos constantes. Trata-se
de ausência observada nesse endpoint e environment fechado, não auditoria global
de syscalls/rede nem execução de98 casos offline novamente.

### B21 — traces reais dos três positivos

TEXT/UUID/override deram0 com uma conexão cada; protocolo reconhecido **196608**
(3.0, sem TLS). Cada sessão observou **19 queries,14 mensagens Bind**:
BEGIN REPEATABLE READ READ ONLY → SET LOCAL pg_catalog → sessão/roles/objetos/
identidades → grants/column/policies/dependencies/deparse de cada tabela → ROLLBACK
→ Terminate. `policyExpressions` sempre depois de `dependencies`, dois binds
separados; ReadyForQuery inicial/final `I`, demais `T`.

Allowlist de14 queries/controles fixos revisados, ligada ao hash exato catalog a7b463;
queries desconhecidas não seriam encaminhadas nem serializadas. SQL normalizado
allowlisted está no JSON; não se normaliza o oracle de expressão SQL do produto.
Não apareceram business reads/DDL/DML/probes/SET ROLE/SQL fornecido pelo operador.
Values de bind não são gravados nem comparados com uma captura de OIDs: a prova
wire aqui é separação/contagem/ordem, não igualdade semântica universal de binds.

### B20 — sinais após evento concreto de PostgreSQL

| Barreira TCP pública | SIGINT | SIGTERM | Limite da prova |
| --- | ---: | ---: | --- |
| Desafio SASL real recebido do servidor e retido |5 |5 | Driver realmente está conectando/autenticando; sem query ainda |
| DataRow real da query `session` recebido e retido |5 |5 | Query real enviada/respondida pelo servidor, promise nativa do client ainda pendente |

Nenhum sinal por timer cego; envio só após callback do frame correspondente.
Quatro JSON `cancelled`, sem conformant/completed falso, sem hang ou resgate.
**Não se afirma backend ainda executando SQL:** ele pode ter concluído a query
enquanto a resposta está retida. Esse subcaso mais forte continua PENDING.

### B19 — falhas nativas observáveis, sem errors forjados

Reset TCP próprio após desafio SASL, após DataRow da query ou ao observar ROLLBACK:
**3/3 exit3**, JSON íntegro e códigos constantes. No rollback resetado, a solicitação
real foi observada, mas não encaminhada; EOF do backend encerra sua transação.
Retenção finita da resposta da query até o timeout nativo: **exit3**, sem rescue.
É fault de transporte/timeout real no client pg, não erro PostgreSQL inventado.
Senha errada real já coberta na matriz41, sem duplicar autenticação nessa fixture.

PENDING: rejeição nativa de FileHandle.close/client.end, payload driver nested
arbitrário, TLS e trace wire dos37 mutators. Hooks privados/FS mock/driver patch
não foram usados para fabricar essa cobertura. Os30 testes do helper de cleanup
de inventário pertencem ao QA-A; não foram executados aqui.

**Total desta execução:57 invocações CLI** (41 matriz +16 frontier):
8×0,19×1,4×2,5×3,17×4,4×5; nenhum6. Isso não é "57 unitários" nem G6 completo.

## Cleanup e retenção

- **38 containers e38 redes únicos**, imagem local `postgres:18.6-alpine`, ID
  `sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5`, PG18.6.
  Teardown owned e readback de ausência dos IDs exatos na mesma execução; sem pull,
  prune ou cleanup amplo. IDs/run IDs e flags estão em matrix.cases e frontier.fixture.
-38 Pools: leases0/closed e `pool-close-confirmed` antes de `docker-cleanup-start`;
  primary/poolCleanup/cleanup nulos ou ausentes (`undefined` no contrato), nenhum resgate.
-16 listeners fechados;11 sessões TCP (22 sockets proxy) com ambos os ends fechados.
  Child e proxy terminam **antes** do Pool/Docker. Dois observers do baseline aguardados.
-57 PIDs CLI aguardados; cinco groups de comandos e supervisor confirmados ausentes.
  Auditoria posterior conferiu63 PIDs Node registrados + supervisor do preflight.
  Processos Docker síncronos ao contrato são aguardados pelo launcher do harness;
  não se afirma ter registrado o PID individual de cada subprocesso Docker efêmero.
- Dois TMPs de snapshot removidos e ausência reconferida. Quatro JSONs frontier
  eram somente inputs próprios e foram removidos com o snapshot; nenhum diretório
  case/Docker residual foi ocultado por essa remoção. Evidence/streams já persistidos
  antes do cleanup. Hashes dos sources e registros OLD conferidos inalterados.

## Execuções, falhas próprias e parada

| Execução | Motivo/classificação | Resultado |
| --- | --- | --- |
| Leituras dirigidas e autoria do supervisor | new code/finding: freeze novo e gaps B18–B21 | somente três paths novos autorizados |
| Syntax check + preflight inicial | preparação da lane | bloqueou antes de tsc/runtime por digest @types/node;0 DB, TMP limpo, supervisor95417 ausente |
| Correção de ordenação do digest | **falha própria**: string path order difere de Python Path component order | pins originais preservados, tentativa inteira em preflightAttempts; nenhum gate/runtime havia rodado |
| Syntax check + preflight corrigido | **falha própria** de instrumentação corrigida | native0,18/230, sem waiver |
| Rodada37 e16 fronteiras | **new code/finding**, primeira/única sobre este freeze |38/38 e16/16 cenários, nenhum finding novo |
| Auditoria documental inicial | **falha própria**: tratou optional primary omitido como key obrigatória | exit1/KeyError; sem efeito em runtime, corrigido para get/null |
| Auditoria documental corrigida | conferência de streams/configs/oracles/IDs/PIDs/TMPs/hashes | exit0, POSTFIX_FINAL_AUDIT_OK; sem repetir código/DB |
| Patch documental de complemento | **falha própria** de contexto digitado incorretamente | primeira tentativa rejeitada sem mudança; corrigida, sem repetir gates |

Novo JSON gerado inicialmente479237 bytes; SHA anterior ao adendo de auditoria
`ef9b5abf5a1ba5f311826a8b95a24e311d8b04e9b7c49f7c3eb87cc40f5198b4`.
Esse fingerprint identifica o raw gerado antes do adendo, não é self-hash recursivo.
`commands`/frontier streams têm hashes próprios verificáveis após o adendo.

**Parada delimitada:** execução focal atual passou os cenários declarados, gaps
acima continuam abertos. Sem alteração de lifecycle, QA final/G6/packaging, aceite
AC3 de011 ou dispensa de G4/G5. Evidência para consumo do QA independente.
Memória consultada: **sim — resumos e handoffs anteriores reaproveitados; sem MCP
midtask, subagentes ou polling de outros atores**.
