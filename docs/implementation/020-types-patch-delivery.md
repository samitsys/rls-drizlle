# 020 — correção explícita dos typings Drizzle RC.5

**Concluída. Story020 Done após QA R2 PASS local PATCHED/CLEAN.**
Os quatro TS2420 foram eliminados no workspace e nos consumidores medidos, com
flags rigorosas e negativos preservados. Sem fallback ao waiver ou mudança runtime.
[Parecer independente](../qa/020-drizzle-rc5-types-patch-review-r2.md).

- [Story020](../stories/020-drizzle-rc5-types-patch.md).
- [Decisão autorizada ADR0013](../decisions/0013-drizzle-rc5-exact-optional-types-patch.md).
- [Contrato e hashes normativos](020-types-patch-design.md).
- Dependência corrente: [story021/CLI](../stories/021-cli-expansion-x01.md), antes019
  nesta worktree; pareceres e closures mantêm os identificadores históricos.

## Escopo

Corrigir somente as quatro interfaces Config de policies/roles PostgreSQL e
Cockroach nas declarations ESM/CommonJS do `drizzle-orm@1.0.0-rc.5`: 15 campos
lógicos, 30 adições explícitas de `| undefined`, oito arquivos. Não remover
`implements`, ocultar diagnósticos ou alterar o runtime. A biblioteca mantém seus
exports ESM; validar declarations `.d.cts` não declara suporte a `require`.

Node26.13.0, npm11.20.0, TypeScript7.0.2 e demais pins permanecem.
`strict:true`, `exactOptionalPropertyTypes:true`, `skipLibCheck:false`; o caminho
corrigido exige PATCHED e CLEAN/native0, sem fallback à admissão antiga.

## Aplicação explícita após instalação

Use o helper explicitamente no root da instalação escolhida. A QA executou estes
fluxos nos ambientes identificados no parecer; esta orientação não é uma nova execução:

```sh
# Desenvolvimento: root do workspace, após instalação normal.
node packages/tenancy/compat/drizzle-rc5-exact-optional-types.mjs --apply --project-root "$PWD"

# Consumidor: root da aplicação, usando somente o helper do pacote instalado.
node node_modules/@rls-drizzle/tenancy-internal/compat/drizzle-rc5-exact-optional-types.mjs --apply --project-root "$PWD"
```

Não há postinstall nem alteração automática de peers. Reaplicar explicitamente
após cada install/ci que reinstale Drizzle. `--check` é read-only e informa
PRISTINE/PATCHED; exit0 de inspeção não prova que o patch está aplicado.

Somente a versão, URL/SRI, preimages e postimages autorizados são aceitos. O SRI
do lock continua identificando o tarball upstream original; a correção acrescenta
identidade de receita/helper e oito hashes pós-patch, sem reescrever o lock.
Estado parcial ou bytes inesperados bloqueiam. Oito renames não constituem
transação atômica; não reparar heurística ou automaticamente uma instalação
interrompida. Mapas de declaração upstream permanecem sem regeneração.

## Validação e execuções

1. Architect: decisão nova autorizada e desenho fechado; sem executar patch/gates.
2. SM/PO: story preparada e validada Ready; sem código/gates.
3. Dev único: implementação integrada do helper, G3, pack e G5 entregue; dez hashes
   conferidos, oito preimages ainda PRISTINE antes do despacho QA; sem gates autorais.
4. QA independente R1: helper check/apply/check/idempotência0, lint0 e typecheck
   **CLEAN/native0**. Tooling17/21 PASS; quatro falhas pelo mesmo finding020-R1-01,
   LF final extra nas fixtures. Sem units/build/tgz/consumidor/exemplo nessa rodada.
5. Coordenador: corrigiu somente EOF dos dois templates independentes; sem alterar
   helper/receita, sem executar testes. Classificação da nova rodada: **finding**.
6. QA R2: cinco gates native0 — lint, typecheck, tooling21/21, units1049/1049 e
   build full/target/emitter0. Duas instalações native0 do mesmo novo tgz:
   consumidor77/77 +exemplo75/75,152 casos/64 X01/quatro faults reais. Negativos
   16 locais +23 legados +11 contextuais preservados, removed/repaired native1
   nos erros locais esperados e TS2578, com baseline0.
7. Fechamento pelo coordenador: hashes/freeze/artefato conferidos, story Review→Done,
   checklist/File List/docs/ledger reconciliados, sem repetir gates.

G3 e três scopes G5 únicos (core-only/Nest/example) tiveram checker/emitter0 com
strict/EOPTtrue, skipLibCheckfalse e noEmitOnErrortrue. Na mesma fixture, ESM4→0 e
CJS4→0 sem trocar source/config/compiler;15 campos aceitam undefined explicitamente,
quatro limites inválidos e quatro TS2578 continuam rejeitados. Core-only não
invoca helper nem usa Drizzle no grafo: o peer está fisicamente presente PRISTINE,
mysql2 ausente; não confundir NOT_USED com ausência física de Drizzle.

Aplicação/idempotência do workspace R1 reutilizadas por hash, sem reaplicação R2;
os4879 arquivos físicos R2 coincidem com o PATCHED R1, somente oito declarações
diferem do upstream. Outros4871 arquivos, JS/CJS/maps/lock/manifest/SRI intactos.
Doctor162/PG53 R4 foram reutilizados pela proveniência R6/onze hashes, não rerodados
nem recontados como testes020. Históricos R1 FAIL e R8 com waiver permanecem.

R2 executou cada gate/modo uma vez; classificação da repetição R1→R2: **finding e
código novo**. Cinco falhas próprias de análise/localização foram corrigidas sobre
os mesmos brutos, sem retry de produto; zero retrabalho de prompt. R1 teve uma
falha própria de parser. As duas leituras SM/PO inexistentes e o check estático
vacuoso do coordenador foram falhas próprias corrigidas, não findings de produto.

Freeze R1:38 arquivos (union do manifesto019/R8 com os dez paths020), agregado
`96acfa9d070a3c9e6085225da1fb9a893059ff0523e49f948132b8e182b52585`.
Freeze R2:mesmos38 paths, somente EOF da fixture alterado, agregado
`1e75393cf0ee87159e3fb1f85f7683f06a3bba79ad4bf85affc80529be032d0c`.
Fontes runtime e source/PG de R8 intactos. Resultados vêm da QA independente,
não são inferidos da autoria. Sete grupos vazios,155 evidências retidas e16 paths
locais ausentes; cleanup owned comprovado, sem recurso desconhecido removido.
Dez fixtures registradas e16 hosts internos drenados; a limitação de retenção dos
IDs físicos de todos os hosts internos permanece explícita no parecer.

## Artefato validado e fechamento

Tgz privado `@rls-drizzle/tenancy-internal@0.0.0`, UNLICENSED,85406 bytes:

`docs/qa/evidence/020-drizzle-rc5-types-patch/r2/consumer-retained/rls-drizzle-tenancy-internal-0.0.0.tgz`

SHA256: `8af16728e05e94d9fadfec56bf61e3b3fa900c4c47dafdaf429779d59ae33620`.
72 membros:70 dist byte-idênticos a R8 +manifest +helper compat0644. Exemplo usou
o mesmo arquivo físico original, sem segundo pack. Aplicação nos dois consumidores
veio do helper instalado no próprio tgz, com pre/postimages físicos, raw/recipe/
helper/run/ordinal e snapshots completos confrontados independentemente.
Report-check e emission-check finalizaram normalmente nos dois entries, native0.

Registro de fechamento e hashes dos logs da última validação:
`docs/implementation/evidence/020-types-patch-closure-r2.json`.

## Histórico e limites

O [fechamento019/R8](evidence/019-cli-expansion-closure-r8.json), tgz e pareceres
R1–R8 ficam intactos. Eles não certificam o novo membro compat do pacote020.
Sem commit, merge, push, PR, publicação, nova dependência/pin ou recurso externo.
Não há promessa de compatibilidade geral, publicação ou suporte upstream corrigido.

Memória consultada: sim — ADR0010, guards013/014, evolução015–017 e QA R8.
Documentação reutilizada: Drizzle RC.5 inspecionado, docs RLS; TypeScript7.0.2/EOPT;
Node26 fs (runtime26.13.0) e npm11 files (runtime11.20.0). Compatibilidade é somente
a medida pela QA, não suporte geral dessas linhas major ou de outros ambientes.
