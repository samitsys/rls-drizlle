# 014 — Delta supply chain da instalação Nest012

**NEST_DEPENDENCY_DELTA_INVENTORIED_PENDING_CANDIDATE_AUDIT** — 05/11/2026.
Preparação read-only do AC5, sob despacho `nest-dependency-supply-chain-delta`.
Não é implementação014, QA, aprovação jurídica, conclusão do AC5 ou release.
Story014 Draft e suas dependências não foram alteradas. **0 runtime, 0 audit,
0 gates, 0 network, 0 install/pack/consumer e 0 subagentes nesta frente.**

## Composição e resultado

O [JSON](evidence/014-nest-dependency-delta.json) contém 104 linhas por path,
206 arestas dirigidas, escopos required/optional/dev, SRI/resolution declarados,
hashes dos manifests e de 106 arquivos de evidência textual, sem executar pacotes.
O template de URL/SRI é explícito e foi conferido nas 104 entradas; os quatro
paths aninhados sob `multer/node_modules/` não foram confundidos com os da raiz.

| Item | Resultado |
| --- | --- |
| Novas instâncias instaladas / nomes distintos | 104 / 100 |
| Novos diretos / transitivos | 6 / 98 |
| Entradas removidas / externas antigas alteradas | 0 / 0 |
| Única entrada preexistente alterada no lock012 | Metadata de `packages/tenancy` |
| Composição instalada | 22 anteriores + 104 novas = 126 externas |
| Lock atual | 166 entradas; 163 externas = 126 instaladas + 37 opcionais off-host reutilizadas |
| Flags novas | 104 `dev:true`; nenhuma nova com flag `optional` ou `hasInstallScript` |
| Texto nominal / README com licença completa | 105 arquivos em 103 pacotes / 1 pacote adicional |
| Arquivos textuais / hashes distintos | 106 / 76 |
| Novos pacotes sem texto local identificado | 0, sem conclusão de suficiência jurídica |
| Divergências semânticas manifest/lock/hidden-lock | 0; `{}` e ausência normalizados somente nas declarações vazias |
| Links inesperados nos 104 roots | 0; nenhum symlink seguido |

Diretos novos: `@nestjs/{common,core,platform-express}@12.3.3`,
`@types/express@5.0.6`, `reflect-metadata@0.2.2`, `rxjs@7.8.2`.
Common/core/reflect/rxjs são peers **opcionais do produto** e DEV locais;
platform-express e tipos Express são DEV de HTTP, não peers required do produto.
Os três peers required anteriores (`@types/pg`, Drizzle, pg) permanecem intactos.
`dev:true` nesta instalação não apaga papéis runtime no futuro consumidor.

Closures por `dependencies`, não execução: peers Nest opcionais alcançam 22 novas
instâncias; adapter HTTP de testes, 77; tipos HTTP, 9. Há sobreposição, não somar.
As arestas preservam os ranges declarados e a resolução pelo path mais próximo.
Quatro peers opcionais novos estão ausentes: class-transformer, class-validator,
microservices e websockets; ausência não é licença nem compatibilidade aprovada.

## Licenças: diferenças observadas, não parecer

Campos escalares novos: **MIT 92, ISC 5, BSD-3-Clause 2, Apache-2.0 2, 0BSD 1,
ausente 2**. Os dois ausentes têm declaração legada `licenses:[{type:"MIT",…}]`
e texto MIT local; não foram silenciosamente convertidos em `license:"MIT"`.

| Path / versão | Evidência e limite concreto |
| --- | --- |
| `node_modules/busboy` 1.6.0; `node_modules/streamsearch` 1.1.0 | Campo escalar ausente no manifest/lock; `licenses` legado MIT e `LICENSE` local. URLs legadas não foram consultadas nem tratadas como vínculo a source exata. |
| `node_modules/@tokenizer/token` 0.3.0 | Sem arquivo nominal; `README.md` contém texto MIT completo, copyright e condição de retenção. Hash próprio, não apenas link/badge ou licença do parent. |
| `node_modules/ieee754` 1.2.1; `node_modules/qs` 6.17.1 | BSD-3-Clause nos campos/textos; retenção source/binário e no-endorsement preservados, não MIT por herança do parent. |
| `node_modules/reflect-metadata` 0.2.2; `node_modules/rxjs` 7.8.2 | Apache-2.0 nos campos e textos; texto Apache/atribuições preservados. `reflect-metadata/CopyrightNotice.txt` é evidência adicional própria. Não foi identificado NOTICE separado neste scan. |
| `node_modules/tslib` 2.9.1 | 0BSD, com `LICENSE.txt` e `CopyrightNotice.txt`. A permissão não tem a condição de retenção do ISC; não renomear como ISC/MIT nem importar o NOTICE do compilador TypeScript. |

Não foi observada expressão dual/split nos campos novos; isso não certifica todo
material incorporado. Nenhum gap textual **novo confirmado** nos 104 pacotes.
Presença de texto e declaração permissiva não equivalem a legal PASS.

## Proveniência reutilizada e pendências preservadas

Fonte012: `evidence/012-integrated-nest.json`, SHA-256
`fe97d4fcd5941af5c252d7adccb409e6e6d6c8f18b2a0144d99f445128fcba5e`.
Reutilizadas 14 respostas registry já retidas: 11 pins, dos quais 6 novos, e
3 respostas `latest`. Raw hashes/UTC e campos estão vinculados no novo JSON;
**nenhum GET novo**. SRI/tarball dos 11 needed foram conciliados com os dados
retidos012; para os 98 novos transitivos, a fonte é lock/hidden-lock/manifest local.
SRI declarado não prova bytes de tarball, autoria, source commit, assinatura ou
attestation verificada. `gitHead`/metadata publicados continuam declarações.
Node26.13.0/npm11.20.0 são identidade **REUSE012**, não nova execução/suporte Nest.

Baseline22: JSON `fecb4c19…dd404f8`; triagem anterior: JSON
`bb4405ff…0131c9`. Seus arquivos permanecem intactos e são identificados com hashes
integrais no novo record. Os 22 hashes de manifests e 23 de textos anteriores
conferiram com a lista física **arquivada012**, sem scan físico dos pacotes antigos.
Os 74 pares de inputs, 9810 entradas físicas e binding do freeze012 foram
rehasheados a partir do próprio record; não se afirma revalidar toda a árvore atual.
Freeze reutilizado: `6965b407…5471ed`.

- **TECH014-01: INVENTORIED_NOT_APPROVED**, somente quanto ao delta instalado Nest.
- **LIC014-01/02/03 e LTR014-D/O/T: preservados.** Drizzle/oxlint continuam com
  gaps de texto/source; TypeScript mantém termos incorporados, `AND LicenseRef`
  não resolvido e source lookup404. Os quatro tarballs e NOTICEs antigos não foram
  baixados, reabertos nem rebaixados. Plataformas/peers ausentes continuam limitados.
- **SEC014-01: NOT_RUN/PENDING_CANDIDATE_AUDIT.** Audit e triagem de relevância/
  reachability do candidato ficam para escopo próprio; não se autoriza correção
  de source, override ou exceção de risco por esta entrega.
- **REL014-01:** decisão humana de nome/licença continua pendente para publicação,
  não bloqueia este inventário ou futuro tgz experimental privado. `UNLICENSED` e
  `private:true` preservados. **G5 PENDING/experimental, tgzDigest:null**, sem waiver.

## Preservação, execuções e cleanup

Hashes antes/depois iguais, com pares completos no JSON:

| Input | SHA-256 |
| --- | --- |
| `package.json` | `299852bdf276d870f8ce3027e1002c7dd3128bee016547f62eff58954dbddcae` |
| `packages/tenancy/package.json` | `19dd78ba6dc55467f859e63bcf6ffc26180bb9ce909ee06de6f5ee54028cc354` |
| `package-lock.json` | `bfe591e19cae0e16917cb7f1c8b369b1ef5d56e5e8e3f7db3f859790666774cf` |
| `node_modules/.package-lock.json` | `2bde9310c5238d66ed46dd911bf64209fb775092cc97360b5c1e7da435db1e92` |

Execuções D0–D5 no JSON: contexto/schema/hash; único scan104; análise dos bytes já
retidos; complemento focal de dois CopyrightNotice; correção de análise; patches e
readback documental. **Falhas próprias de instrumentação**, não findings do produto:
seletor inicial não capturou `CopyrightNotice.txt`; contador provisório incluiu
metadata do workspace no hidden lock e helper simplificado de closure ignorou
resolução aninhada. Corrigidos usando lista/arestas já retidas e dois paths exatos,
sem repetir aquisição, instalação ou gates. `{}` versus ausência não virou finding
semântico. Nenhum retrabalho de prompt. `RTK.md` herdado estava ausente.

Somente stdlib Python/leitura de texto/hash e `functions.patch` para os dois records.
Limite de 4MiB por manifest/texto e 30.000 entradas por pacote; sem seguir symlinks.
Nenhuma leitura de `.checked`, `.test-dist`, outputs/gates QA012, secrets ou consumidor externo.
Nenhum TMP, serviço, child duradouro, pool, socket, DB, container ou rede próprios
criados: **cleanup sem recursos próprios**, nada para remover. Logs stdout geridos
pelo harness não são TMP criado pelo agente. Parada nestes dois records.

Memória consultada: **sim** — briefing/handoff-list/query read-only e FINALs do
coordenador; inventário22, triagem e instalação012 reaproveitados. Não foram
consumidos handoffs alheios, criadas páginas ou alterados registros compartilhados.
