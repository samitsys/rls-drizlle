# QA independente — fechamento001/015/016/017

Data: **06/11/2026**. **INDEPENDENT_CLOSURE_ELIGIBLE_WITH_EXPERIMENTAL_AND_EDITORIAL_NOTES**.
Uma revisão conjunta independente dos autores. Nenhuma story/status/ledger foi alterada.

| Story | Veredito | Decisão para o coordenador |
| --- | --- | --- |
| 001 | **PASS** | AC1–4 atendidos; pode concluir pela sequência de status vigente. |
| 015 | **CONCERNS — fechamento experimental elegível** | AC1–8 comprovados no recorte contratado; reconciliar Docs/handoff, QA e File List. |
| 016 | **CONCERNS — fechamento delimitado elegível** | AC1–7 atendidos pelo conjunto de evidências abaixo, com limites de instrumentação preservados. |
| 017 | **CONCERNS — fechamento experimental elegível** | AC1–5/7/8 podem ser marcados; AC6 depende das correções editoriais exatas abaixo. |

Não é TSC/G3/G5 strict PASS, suporte geral, certificação RLS universal, aprovação
jurídica ou publicação. O aceite experimental dos **quatro TS2420** vem do
**ADR0010 já aceito pelo usuário**, não desta QA. Cláusulas antigas de sete erros,
proibição de mysql2 ou zero diagnóstico G5 foram pontualmente superadas por ele.
**G4, isolamento, integridade e cleanup não receberam waiver.**

## Proveniência: nenhuma aprovação emprestada entre digests

Conferidos integralmente os JSONs e seus hashes:

| Evidência reaproveitada | SHA256 |
| --- | --- |
| QA014 final —988 units/69 focais/88 instalados | `c44870e1fc3be483d4bb6ce9b7cdd3bbcb44fd27a91333ebc1f2faa2077fa788` |
| QA017 PostgreSQL externo r2 —16 casos/18 oracles | `5645f5fd5a075e9fec789441c68e336f6a24e04c25a01e28ee170c141e604af0` |
| Q8 runtime015 | `befac4a6b0a5ec30f4c529bf1656130632e3a2de743c8558a5d44cf5f6d7926d` |
| Q7 doctor016 | `08d49ec2e40944ed2b3556821c3124c38aa685b83a712916303e4ea8c8a9f223` |

- **29/29 fontes** atuais iguais aos inputs do build combinado014; os **58 hashes
  de outputs** do receipt `c5beaafe` coincidem com a PackAuthority `416f39d8`.
- **16/16 fontes runtime/Nest/core** iguais ao checker original Q8, cujo hash
  `461505b8` foi conferido. **36/36 fontes/testes/fixtures** da closure Q7 iguais.
  D2/T3 estão incorporados, não apenas descritos em documentação.
- Artefato único **`08d00b5ad3a87d2e36f14ab374677f21dd169f1233849e60cec41536d0efecf2`**,
  **54322 bytes/59 membros**. É o mesmo dos88 casos instalados e dos faults r2.
  SHA256/SHA512/SRI e lista de membros conferidos antes/depois da nova lane.
  Todos59 arquivos instalados tiveram bytes/hashes/modes conferidos antes/depois.
- Q8/Q7 conservam seus alcances históricos:698 units e450 units/61 fixtures
  respectivamente. Não foram convertidos em testes instalados nem somados aos988.
  O novo aceite conjunto usa também as lanes instaladas reais014/r2 do digest acima.

## Rastreabilidade dos critérios

### 001 — Docusaurus

| AC | Prova e qualificador |
| --- | --- |
| 1 | Site independente, manifest/lock próprios, configuração TS e idioma pt-BR; typecheck0/build0 na cópia física atual. |
| 2 | `website/docs/intro.mdx` descreve infraestrutura em desenvolvimento, sem APIs ou garantias futuras apresentadas como implementadas. |
| 3 | Só introdução publicada; HTML gerado sem rotas de blog/tutorial. Diretórios scaffold vazios não são páginas de demonstração. |
| 4 | Dependências físicas atuais,6/6 testes, typecheck0/build0 e comandos no README do site. Audit0 permanece evidência **histórica de04/11**, não auditoria nova. |

Não havia raw imutável vinculado por hash para reaproveitar integralmente o gate
de04/11; executado somente o site em sandbox, sem install/ci/audit. Docusaurus
3.10.2/TS6.0.3/React19.3.1; Node26.13.0/npm11.20.0. Build preservou o warning
experimental de localStorage, sem falha. HTML pt-BR e conteúdo do projeto conferidos.

### 015 — runtime contextual

| AC | Prova e limite atual |
| --- | --- |
| 1 — bootstrap/tipos/budgets | Q8 configuração, snapshots, limites e tipos; fontes idênticas e suíte combinada988. Budgets não são SLO medido. |
| 2 — autoridade/perfil | Q8 spoofing/perfil/cross-org e I-CONTEXT instalado com oracles. Membership/autenticação são da aplicação, não da biblioteca. |
| 3 — captura/validação | Q8 descriptors, arrays, snapshots, canários e barreira real de acquire; metadata não recebe principal/resolução bruta. Exceção do getter legado preservada. |
| 4 — ausência/vazio | Q8 presence/null/undefined/allow/deny e policies reais; instalado identity-only e EMPTY_DENY acquire0/work0. Vazio allow não é wildcard. |
| 5 — preflight/setup | Q8 todas as keys/ACKs; r2 instalado cobre native-second/native-last/ack-second/ack-last: work0, rollback1/ACK1, commit0, descarte e replacement limpo. |
| 6 — lifecycle | Mesmo engine pg-owned/ALS/savepoints, Q8 root/nested/erros e lanes instaladas; provas nativas011 mantêm seu alcance, sem prometer COMMIT reversível ou replay. |
| 7 — Nest/migração/inferência | Q8 sync/async/legado/registry; instalado DI/HTTP e23+11 negativos; snippet literal confirma declarations públicas root/drizzle/nest sem erro local. |
| 8 — isolamento/privacidade | Q8 quatro fixtures/CRUD/upsert/raw/prepared/relações/same-PID LOCAL/reuse/concorrência; instalado014+r2 com role efetiva/oracles/cleanup. Não é sandbox de SQL hostil. |

Pode marcar AC1–8. Tasks Docs/handoff e QA precisam registrar este aceite conjunto
e suas evidências, não apenas o antigo PASS_SCOPED_RUNTIME015. Atualizar File List;
nenhuma nova execução técnica é exigida por essa reconciliação documental.

### 016 — doctor

| AC | Prova e limite atual |
| --- | --- |
| 1 — ambiente/captura | Q3 duas sessões reais por lane Alpine/Debian, captura `bf7b6ad3`; Q7 replays e fontes/identidades idênticas. Sem wildcard de build. |
| 2 — identidade não ocultada | V1 organizacional mantém lacuna histórica explícita; V2 reconheceu cinco tabelas protected, incluindo identidade sem tenant, não shared artificial. |
| 3 — inventário estrito | Q7 parser/budgets/negativos e combinado988; CLI instalado V1/schema1 e V2/schema2. V1 não foi reinterpretado por tentativa. |
| 4 — subset fechado | Q3 39 assinaturas e duas sessões/lane; Q7 baseline positivo e mutações/guards com zero-deparse unitário. Parser allOf2–16, matcher só folhas/2/3 capturados. |
| 5 — read-only | `catalog.ts:217–227` exige eligibility antes de pg_get_expr; catálogo/roles/grants/metadata/shadows reais Q7 e unknown instalado. Sem probes de dados ou SQL do inventário. |
| 6 — resultados/exits | Q7 CLI reais0/1/3/4; casos instalados0–5, inclusive SIGINT/native5. Unsupported/inconclusive não promovidos a conformant; privacidade/cleanup conservados. |
| 7 — matriz real | Q7 **61 fixtures**:37 legadas+24 V2;63 testes incluem dois pais. Contraprovas reais e122 verificações exact-ID. CLI instalado complementa formatos/sinais/lifecycle, não recertifica SQL universal. |

Aceite de AC7 é do contrato demonstrado por essas evidências, não da instrumentação
mais forte que o Q7 explicitamente não executou. **Não houve novo trace SQL integral,
contador de execução de função custom ou cancelamento V2 conectado-after-auth
determinístico.** Main/inventory-cleanup mantêm os bytes da closure Q7 e sua
fronteira legada013; a evidência histórica013 tem sinais com client conectado
pendente, enquanto014 prova native5 no bin real após postgres-startup. Não confundir
este último endpoint inerte com autenticação/SQL PostgreSQL executado.

Esses limites não demonstram defeito atual de RLS/instalação/funcionamento nem
justificam inventar novo gate. Permanecem ressalvas, sem alegação de que uma função
custom foi monitorada por contador ou de que todos os bytes SQL foram interceptados.
Pode marcar AC1–7 mantendo estes qualificadores no fechamento.

### 017 — entrega instalada

| AC | Prova e decisão |
| --- | --- |
| 1 — inputs/ownership | Reconciliação16 runtime+36 doctor+29 build e cadeia build→PackAuthority→digest; coordenador continua único escritor de status/ledger. Pode marcar. |
| 2 — artefato | Build condicionado real/58 outputs/exports/bin;59 membros/bytes/SRI/modes conferidos novamente na instalação focal. Sem novo build/pack. Pode marcar. |
| 3 — consumidor/tipos | Core-only0; Nest/exemplo native1/emitter2 exact4,23+11 negativos preservados; snippet literal strict sem diagnóstico local. **Atendido sob ADR0010, não strict PASS.** Pode marcar com essa supersessão explícita. |
| 4 — runtime F1/F3 |88 instalados; I-CONTEXT17+9 HTTP por lane; r2 mesmo digest16/18 oracles/quatro faults. Reuse saudável, LOCAL rollback e discard/replacement são provas distintas. Pode marcar. |
| 5 — CLI |12 casos/lane no bin instalado: V1/V2, Debian observado, identidade/eq/memberOf/allOf, unknown/drift/native5. Não se estende a builds desconhecidos. Pode marcar. |
| 6 — exemplo/docs | Exemplo executado e snippet literal agora compilado. **Aguardar somente a reconciliação editorial abaixo**; SQL DDL continua ilustrativo e não executado nesta QA. |
| 7 — gates/digest | QA014988/69/88 e r2 preservados, sem rerun. Quatro TS2420 exatos/native1 e emitter2 são admissão experimental ADR0010, não sete/zero ou waiver G4. Pode marcar com qualificador. |
| 8 — privacidade/cleanup | Workers CLOSED/native0, recursos owned/IDs014+r2 ausentes; nova lane encerrada/temporários removidos. Sem autoaprovação, status remoto ou publicação. Pode marcar. |

## Snippet literal — nova evidência, não substituição pelo exemplo

Extraído **sem alteração** do fence TypeScript `README.md:92–182`:5064 bytes,
SHA256 **`2cded8942ed3a97f6552778c4816ac6c6c6911220feb3700a8d1f92b66a6e5df`**.
README observado: `2ecf47e0fa6597c94d137027dd7b9fa2d333d6e9d91109ff21be5a6e729d1d7b`.

Instalação normal engine-strict em sandbox externo físico, sem source/workspace/
alias/symlink para node_modules da raiz, HOME/cache/configs/env fechados. Pins:
Nest common/core12.3.3, reflect0.2.2, rxjs7.8.2, Drizzle1.0.0-rc.5, pg/types8.23.1,
mysql2 dev3.24.6, TS7.0.2/types-node26.6.6. Lock/SRI preservados no JSON.

Uma compilação `--noEmit --pretty false --locale en --listFiles`, config NodeNext,
strict/EOPT/noUncheckedIndexedAccess:true e skipLibCheck:false. **Native1,
quatro TS2420 exatos, zero locais/inesperados, zero emissão.** Grafo1137 arquivos
inteiramente no sandbox, incluindo as três declarations públicas root/drizzle/nest.
Classificação reutiliza `parseCompiler`/`classify` originais com DrizzleRoot físico,
versão, paths/posições/mensagens completos e multiplicidade; não só quatro códigos.
Compiler native SHA `a82f7313` igual ao usado no candidato014.

**Não executei `demo(pool)`, query, conexão ou DDL do README.** Esta evidência cobre
compilação literal, não lifecycle runtime ou aplicação do SQL ilustrativo.

## Condições editoriais mínimas para fechar, sem novo gate

1. **README:** substituir “snippets não compilados” pelo resultado literal acima e
   linkar este fechamento; manter SQL ilustrativo, native1 e experimental.
2. **`docs/architecture.md`, `docs/security.md`, `docs/compatibility.md`:** retirar
   a alegação atual de setter instalado ainda ausente, apontando r2 e seus quatro
   faults. Separar históricos AUTHORED_PENDING_QA do estado executado014/r2.
3. **`docs/planning/cli-contract.md`:** adicionar estado vigente e links Q7/QA014,
   mantendo I2 antigo como histórico, builds fechados e os limites016 acima.
4. **Stories015–017:** registrar a supersessão ADR0010, este aceite, checklist/
   File List reais e transições **InProgress → Review → Done** pelo coordenador.
   Na001, reconciliar o rótulo atual Ready for Review com Review antes de Done.
5. Não alterar o README hash-pinned do template do exemplo apenas para atualizar
   status. Não resolver nome/licença/release por inferência.

Este parecer **não aprova antecipadamente texto futuro não lido**. O coordenador
deve conferir que aplicou exatamente esses ajustes. Se forem somente editoriais,
sem ampliar garantias nem modificar código/artefato, não precisam de novo gate ou
nova rodada QA. AC6/017 e tarefas documentais só podem ser marcados depois disso.

## Execuções e cleanup

- Uma rodada de revisão/read-only por AC, hashes e dados nativos já retidos.
- Uma normal install e **uma compilação do snippet**; nenhum rerun988/88/16,
  typecheck da biblioteca, audit, build/pack da biblioteca ou PostgreSQL.
- Site: **um test6/6**, **duas tentativas typecheck** (só a segunda é válida),
  **um build0**. Todos na cópia, sem escrita no website do checkout.
- **Falha própria1:** membro README opcional da autoridade foi tratado como
  obrigatório no preflight; interrompeu antes de install/compiler/site. Raw retido.
- **Falha própria2:** cópia dereferenced de `.bin` rompeu o launcher tsc; não era
  finding do produto. Corrigida preservando54 symlinks internos verificados. Só o
  typecheck foi repetido; snippet/install/seis testes não foram repetidos.
- Retrabalho de prompt0/subagentes0. Nenhum finding de produto novo aberto.
- Todos os três diretórios temporários desta QA foram removidos **na respectiva
  execução**, por dev/ino e grupo encerrado; ausência registrada. Todos os PGIDs
  próprios ausentes, sem timeout/escalation. Retenções históricas Q8/014 não tocadas.

## Artefatos e memória

[JSON completo](evidence/001-015-017-closure-review.json), SHA256
**`e12fa59838833c524ea0aa9bff5f2622d9f8743f38688d3e19bf9d23c3179390`**:
ACs/veredictos, source manifests, comandos/raw dos três runs, compiler graph,
diagnósticos completos, flags/lock, hashes/tar e cleanup. Os dois erros de
instrumentação anteriores ficam aninhados como históricos, não apagados.
[Coletor focal](evidence/001-015-017-closure-review.mjs).

**Memória consultada: sim** — briefing/listagem/busca dirigida e contexto do
coordenador, Q8/Q7/c448/r2/ADR0010 reaproveitados; nenhum handoff alheio consumido.
Documentação TypeScript via grounded-docs/TSConfig oficial (não indexada; fetch
oficial), compatibilidade verificada com TS7.0.2 real/showConfig. Docs já consultadas
Node26/pg8.23.1/Nest12.3.3/DrizzleRC.5 reutilizadas; nenhuma nova API externa de
runtime implementada. `/Users/satanare/RTK.md` ausente: falha própria de leitura,
sem efeito no produto. Nenhum acesso ao projeto excluído no despacho.
